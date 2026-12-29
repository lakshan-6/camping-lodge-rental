// Run with Node 22.18+ using node --test tests/public-forms.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { limitSender, readPublicForm } from '../lib/public-form-guard.ts';

const origin = 'https://www.campinglodgelk.com';
function form(body, headers = {}, action = 'contact') {
  return readPublicForm(new Request(origin + '/api/' + action, {
    method: 'POST', body,
    headers: { 'content-type': 'application/json', origin, ...headers },
  }), action);
}

test('same-site JSON, Unicode and optional empty honeypot', async () => {
  const fields = { message: 'ආයුබෝවන්', website: '' };
  assert.deepEqual(await form(JSON.stringify(fields)), fields);
});

test('direct loopback preview accepts its own port only', async () => {
  const headers = { host: '127.0.0.1:3596', origin: 'http://127.0.0.1:3596' };
  assert.deepEqual(await form('{}', headers), {});
  assert.equal((await form('{}', { ...headers, origin: 'http://127.0.0.1:5555' })).status, 403);
});

test('reject malformed, oversized and automated submissions', async () => {
  assert.equal((await form('{')).status, 400);
  assert.equal((await form('[]')).status, 400);
  assert.equal((await form('{"website":"bot"}')).status, 400);
  assert.equal((await form('{}', { origin: 'https://other.example' })).status, 403);
  assert.equal((await form('{}', { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await form('අ'.repeat(12000))).status, 413);
  assert.equal((await form('{}', { 'content-length': '99999' })).status, 413);
});

test('independent sender limits with retry guidance', () => {
  for (let i = 0; i < 3; i++) assert.equal(limitSender('contact', 'test@example.org'), undefined);
  const response = limitSender('contact', ' TEST@example.org ');
  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get('Retry-After')) > 0);
  assert.equal(limitSender('subscribe', 'test@example.org'), undefined);
});

test('process cap protects against changing sender addresses', async () => {
  for (let i = 0; i < 60; i++) {
    const result = await form('{}', {}, 'subscribe');
    assert.deepEqual(result, {});
  }
  assert.equal((await form('{}', {}, 'subscribe')).status, 429);
});
