import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseInitiateResponse,
  formatCode,
  failureReason,
  isExpired,
  createQuickConnectFlow,
} from '../../src/Jellio/Frontend/runtime/quickConnectFlow.js';

function fakeEnv() {
  let t = 0;
  let nextId = 1;
  const timers = new Map();
  return {
    now: () => t,
    setTimeout: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { fn, at: t + ms });
      return id;
    },
    clearTimeout: (id) => timers.delete(id),
    pollMs: 2000,
    ttlMs: 10000,
    pending: () => timers.size,
    async tick(ms) {
      t += ms;
      const due = [...timers.entries()].filter(([, v]) => v.at <= t);
      for (const [id, v] of due) {
        timers.delete(id);
        v.fn();
      }
      await new Promise((r) => setImmediate(r));
    },
  };
}

function harness(api) {
  const env = fakeEnv();
  const events = [];
  const flow = createQuickConnectFlow(
    api,
    {
      onCode: (c) => events.push(['code', c]),
      onSuccess: (r) => events.push(['ok', r]),
      onError: (e) => events.push(['err', e]),
    },
    env,
  );
  return { env, events, flow };
}

test('parseInitiateResponse requires a code and a secret', () => {
  assert.deepEqual(parseInitiateResponse({ Code: '123456', Secret: 'abc' }), { code: '123456', secret: 'abc' });
  assert.equal(parseInitiateResponse({ Code: '123456' }), null);
  assert.equal(parseInitiateResponse({ Secret: 'abc' }), null);
  assert.equal(parseInitiateResponse(null), null);
});

test('formatCode groups six digits and leaves others alone', () => {
  assert.equal(formatCode('123456'), '123 456');
  assert.equal(formatCode('1234'), '1234');
});

test('failureReason maps statuses', () => {
  assert.equal(failureReason(404), 'expired');
  assert.equal(failureReason(401), 'disabled');
  assert.equal(failureReason(500), 'error');
  assert.equal(failureReason(0), 'error');
});

test('isExpired compares against the ttl', () => {
  assert.equal(isExpired(0, 299999, 300000), false);
  assert.equal(isExpired(0, 300000, 300000), true);
});

test('polls until authenticated, then signs in once', async () => {
  let connects = 0;
  const h = harness({
    initiate: async () => ({ Code: '654321', Secret: 's1' }),
    connect: async (s) => {
      assert.equal(s, 's1');
      connects++;
      return { Authenticated: connects >= 3 };
    },
    authenticate: async (s) => ({ AccessToken: 't', secret: s }),
  });
  await h.flow.start();
  assert.deepEqual(h.events, [['code', '654321']]);
  await h.env.tick(2000);
  await h.env.tick(2000);
  assert.equal(h.events.length, 1);
  await h.env.tick(2000);
  assert.equal(connects, 3);
  assert.deepEqual(h.events[1], ['ok', { AccessToken: 't', secret: 's1' }]);
  assert.equal(h.env.pending(), 0);
});

test('does not start a new poll while one is in flight', async () => {
  let release;
  let calls = 0;
  const h = harness({
    initiate: async () => ({ Code: '111111', Secret: 's' }),
    connect: () => {
      calls++;
      return new Promise((r) => (release = r));
    },
    authenticate: async () => ({}),
  });
  await h.flow.start();
  await h.env.tick(2000);
  await h.env.tick(2000);
  assert.equal(calls, 1);
  assert.equal(h.env.pending(), 0);
  release({ Authenticated: false });
  await new Promise((r) => setImmediate(r));
  assert.equal(h.env.pending(), 1);
});

test('stops with expired after the ttl', async () => {
  const h = harness({
    initiate: async () => ({ Code: '111111', Secret: 's' }),
    connect: async () => ({ Authenticated: false }),
    authenticate: async () => ({}),
  });
  await h.flow.start();
  for (let i = 0; i < 6; i++) await h.env.tick(2000);
  assert.deepEqual(h.events[h.events.length - 1], ['err', 'expired']);
  assert.equal(h.env.pending(), 0);
});

test('maps request failures to reasons', async () => {
  const a = harness({
    initiate: async () => {
      throw Object.assign(new Error('x'), { status: 401 });
    },
  });
  await a.flow.start();
  assert.deepEqual(a.events, [['err', 'disabled']]);

  const b = harness({
    initiate: async () => ({ Code: '111111', Secret: 's' }),
    connect: async () => {
      throw Object.assign(new Error('x'), { status: 404 });
    },
  });
  await b.flow.start();
  await b.env.tick(2000);
  assert.deepEqual(b.events[1], ['err', 'expired']);

  const c = harness({ initiate: async () => ({}) });
  await c.flow.start();
  assert.deepEqual(c.events, [['err', 'error']]);
});

test('cancel stops polling and silences results', async () => {
  let release;
  const h = harness({
    initiate: async () => ({ Code: '111111', Secret: 's' }),
    connect: () => new Promise((r) => (release = r)),
    authenticate: async () => ({}),
  });
  await h.flow.start();
  await h.env.tick(2000);
  h.flow.cancel();
  release({ Authenticated: true });
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(h.events, [['code', '111111']]);
  assert.equal(h.env.pending(), 0);
});
