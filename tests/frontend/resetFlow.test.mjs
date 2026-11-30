import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeResetMode, screenAfterResetRequest } from '../../src/Jellio/Frontend/runtime/resetFlow.js';

test('normalizeResetMode only accepts email, any case', () => {
  assert.equal(normalizeResetMode('email'), 'email');
  assert.equal(normalizeResetMode(' EMAIL '), 'email');
  assert.equal(normalizeResetMode('code'), 'code');
  assert.equal(normalizeResetMode('junk'), 'code');
  assert.equal(normalizeResetMode(undefined), 'code');
  assert.equal(normalizeResetMode(null), 'code');
});

test('code mode keeps the reset code form after a successful request', () => {
  assert.equal(screenAfterResetRequest('code', null), 'code');
  assert.equal(screenAfterResetRequest(undefined, null), 'code');
});

test('email mode shows the confirmation after success', () => {
  assert.equal(screenAfterResetRequest('email', null), 'email-sent');
});

test('email mode gives the same answer for a 4xx', () => {
  assert.equal(screenAfterResetRequest('email', 400), 'email-sent');
  assert.equal(screenAfterResetRequest('email', 404), 'email-sent');
});

test('server and network failures still surface as errors', () => {
  assert.equal(screenAfterResetRequest('email', 500), 'error');
  assert.equal(screenAfterResetRequest('email', undefined), 'error');
  assert.equal(screenAfterResetRequest('code', 404), 'error');
  assert.equal(screenAfterResetRequest('code', undefined), 'error');
});
