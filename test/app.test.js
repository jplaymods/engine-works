import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../worker.js';

function environment() {
  const database = new DatabaseSync(':memory:');
  database.exec(readFileSync(new URL('../migrations/0001_initial.sql', import.meta.url), 'utf8'));
  const statement = (sql, params = []) => ({
    bind: (...values) => statement(sql, values),
    first: async () => database.prepare(sql).get(...params) ?? null,
    all: async () => ({ results: database.prepare(sql).all(...params) }),
    run: async () => ({ meta: database.prepare(sql).run(...params) }),
  });
  return { DB: { prepare: statement }, ASSETS: { fetch: () => new Response('frontend') }, close: () => database.close() };
}
function request(path, method = 'GET', data, origin = 'https://app.example') {
  return new Request('https://app.example/api' + path, {
    method, headers: { Origin: origin, 'Content-Type': 'application/json' },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
}
test('visitors can save, list, and delete shared ideas immediately without accounts or cookies', async () => {
  const env = environment();
  try {
    assert.deepEqual(await (await worker.fetch(request('/ideas'), env)).json(), []);
    const saved = await worker.fetch(request('/ideas', 'POST', { text: '  Our first idea  ' }), env);
    assert.equal(saved.status, 201); assert.equal(saved.headers.get('Set-Cookie'), null);
    const rows = await (await worker.fetch(request('/ideas'), env)).json();
    assert.equal(rows.length, 1); assert.equal(rows[0].text, 'Our first idea');
    assert.equal((await worker.fetch(request('/ideas/' + rows[0].id, 'DELETE'), env)).status, 200);
    assert.deepEqual(await (await worker.fetch(request('/ideas'), env)).json(), []);
    assert.equal((await worker.fetch(request('/ideas/' + rows[0].id, 'DELETE'), env)).status, 404);
    for (const path of ['/register', '/login', '/logout', '/me']) assert.equal((await worker.fetch(request(path), env)).status, 404);
    assert.deepEqual(await (await worker.fetch(request('/health'), env)).json(), { ok: true, database: 'connected' });
    assert.equal(await (await worker.fetch(new Request('https://app.example/'), env)).text(), 'frontend');
  } finally { env.close(); }
});
test('invalid input and cross-origin mutations are rejected', async () => {
  const env = environment();
  try {
    for (const text of ['', '   ', 'x'.repeat(201), null, 42]) assert.equal((await worker.fetch(request('/ideas', 'POST', { text }), env)).status, 400);
    const malformed = new Request('https://app.example/api/ideas', { method: 'POST', headers: { Origin: 'https://app.example', 'Content-Type': 'application/json' }, body: '{' });
    assert.equal((await worker.fetch(malformed, env)).status, 400);
    assert.equal((await worker.fetch(request('/ideas', 'POST', { text: 'x'.repeat(5000) }), env)).status, 400);
    assert.equal((await worker.fetch(request('/ideas', 'POST', { text: 'Forged' }, 'https://evil.example'), env)).status, 403);
    assert.equal((await worker.fetch(request('/ideas/1', 'DELETE', undefined, 'https://evil.example'), env)).status, 403);
    assert.deepEqual(await (await worker.fetch(request('/ideas'), env)).json(), []);
  } finally { env.close(); }
});
test('the local preview accepts its forwarded origin without overriding the production origin', async () => {
  const env = environment();
  try {
    const headers = { 'Content-Type': 'application/json', Origin: 'https://p-test.eloc-cyber.com', 'X-Forwarded-Host': 'p-test.eloc-cyber.com', 'X-Forwarded-Proto': 'https' };
    const init = { method: 'POST', headers, body: JSON.stringify({ text: 'Preview idea' }) };
    assert.equal((await worker.fetch(new Request('http://127.0.0.1:5173/api/ideas', init), env)).status, 201);
    assert.equal((await worker.fetch(new Request('https://app.example/api/ideas', init), env)).status, 403);
    assert.equal((await worker.fetch(new Request('http://127.0.0.1:5173/api/ideas', { ...init, headers: { ...headers, Origin: 'https://evil.example' } }), env)).status, 403);
  } finally { env.close(); }
});
