// Pure Quick Connect pieces: response mapping, expiry and the poll loop.
// No DOM or network access here so the flow can be tested with fake timers.

export const QUICK_CONNECT_POLL_MS = 2000;
export const QUICK_CONNECT_TTL_MS = 5 * 60 * 1000;

export function parseInitiateResponse(body) {
  const code = body && body.Code != null ? String(body.Code).trim() : '';
  const secret = body && typeof body.Secret === 'string' ? body.Secret : '';
  if (!code || !secret) return null;
  return { code: code, secret: secret };
}

export function formatCode(code) {
  const text = String(code || '');
  return text.length === 6 ? text.slice(0, 3) + ' ' + text.slice(3) : text;
}

// Maps an HTTP status from the Quick Connect endpoints to a failure reason.
export function failureReason(status) {
  if (status === 404) return 'expired';
  if (status === 401 || status === 403) return 'disabled';
  return 'error';
}

export function isConnectAuthenticated(body) {
  return !!(body && body.Authenticated === true);
}

export function isExpired(startedAt, now, ttlMs) {
  return now - startedAt >= (ttlMs == null ? QUICK_CONNECT_TTL_MS : ttlMs);
}

// api: { initiate(), connect(secret) -> body, authenticate(secret) -> result }
// Failures reject with an error carrying .reason ('expired'|'disabled'|'error').
// Polls never overlap: the next one is scheduled after the previous settles.
export function createQuickConnectFlow(api, handlers, env) {
  const opts = env || {};
  const now = opts.now || Date.now;
  const schedule = opts.setTimeout || setTimeout;
  const unschedule = opts.clearTimeout || clearTimeout;
  const pollMs = opts.pollMs || QUICK_CONNECT_POLL_MS;
  const ttlMs = opts.ttlMs || QUICK_CONNECT_TTL_MS;

  let cancelled = false;
  let finished = false;
  let timer = null;
  let secret = '';
  let startedAt = 0;

  function fail(err) {
    if (cancelled || finished) return;
    finished = true;
    handlers.onError((err && err.reason) || failureReason(err && err.status));
  }

  function next() {
    if (cancelled || finished) return;
    timer = schedule(poll, pollMs);
  }

  async function poll() {
    timer = null;
    if (cancelled || finished) return;
    if (isExpired(startedAt, now(), ttlMs)) {
      fail({ reason: 'expired' });
      return;
    }
    try {
      const body = await api.connect(secret);
      if (cancelled || finished) return;
      if (!isConnectAuthenticated(body)) {
        next();
        return;
      }
      const result = await api.authenticate(secret);
      if (cancelled || finished) return;
      finished = true;
      handlers.onSuccess(result);
    } catch (err) {
      fail(err);
    }
  }

  async function start() {
    try {
      const info = parseInitiateResponse(await api.initiate());
      if (cancelled) return;
      if (!info) {
        fail({ reason: 'error' });
        return;
      }
      secret = info.secret;
      startedAt = now();
      handlers.onCode(info.code);
      next();
    } catch (err) {
      fail(err);
    }
  }

  function cancel() {
    cancelled = true;
    if (timer != null) unschedule(timer);
    timer = null;
  }

  return { start: start, cancel: cancel };
}
