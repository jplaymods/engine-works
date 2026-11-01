import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../worker.js';
import { simulate } from '../game/rules.mjs';
import { ARRANGEMENTS, CATALOG, METALS, PLASTICS } from '../game/parts.mjs';

function environment() {
  const database = new DatabaseSync(':memory:');
  for (const file of ['0001_initial.sql', '0002_engine_builds.sql']) {
    database.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  }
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
function spec(overrides = {}) {
  return {
    block: { arrangement: 'inline', displacement: 'standard', cylinders: 4 },
    pistons: 'cast-std',
    camshaft: 'stock',
    head: 'stock-8v',
    induction: { id: 'na', psi: 0 },
    exhaust: 'stock',
    fuel: 'regular',
    drivetrain: 'rwd',
    transmission: { finalDrive: 3.9 },
    boltPattern: '5x100',
    materials: { metal: 'aluminum', plastic: 'abs', plasticShare: 0 },
    ...overrides,
  };
}
test('visitors can simulate, save, list, and delete shared builds without accounts or cookies', async () => {
  const env = environment();
  try {
    assert.deepEqual(await (await worker.fetch(request('/builds'), env)).json(), []);
    const catalog = await (await worker.fetch(request('/catalog'), env)).json();
    assert.ok(Array.isArray(catalog.slots) && catalog.slots.length >= 5);
    assert.ok(catalog.catalog.drivetrain.some((part) => part.id === 'quattro'));
    assert.ok(catalog.displacements.some((part) => part.litersPerCylinder === 1));
    assert.ok(catalog.metals.length === 10 && catalog.plastics.length === 6);
    assert.ok(catalog.catalog.head.length === 8);
    assert.ok(catalog.catalog.pistons.length === 7);
    assert.ok(catalog.catalog.exhaust.length === 9);
    assert.ok(catalog.catalog.drivetrain.length === 12);
    const dyno = await (await worker.fetch(request('/simulate', 'POST', { spec: spec() }), env)).json();
    assert.equal(typeof dyno.stats.power, 'number');
    assert.ok(dyno.stats.reliability > 0 && dyno.stats.reliability <= 100);
    const saved = await worker.fetch(request('/builds', 'POST', { name: '  First build  ', spec: spec() }), env);
    assert.equal(saved.status, 201); assert.equal(saved.headers.get('Set-Cookie'), null);
    const savedBody = await saved.json();
    assert.equal(typeof savedBody.power, 'number');
    const rows = await (await worker.fetch(request('/builds'), env)).json();
    assert.equal(rows.length, 1); assert.equal(rows[0].name, 'First build');
    assert.equal(rows[0].spec.block.cylinders, 4);
    assert.equal(rows[0].spec.materials.plasticShare, 0);
    assert.equal((await worker.fetch(request('/builds/' + rows[0].id, 'DELETE'), env)).status, 200);
    assert.deepEqual(await (await worker.fetch(request('/builds'), env)).json(), []);
    assert.equal((await worker.fetch(request('/builds/' + rows[0].id, 'DELETE'), env)).status, 404);
    for (const path of ['/register', '/login', '/logout', '/me']) assert.equal((await worker.fetch(request(path), env)).status, 404);
    assert.deepEqual(await (await worker.fetch(request('/health'), env)).json(), { ok: true, database: 'connected' });
    assert.equal(await (await worker.fetch(new Request('https://app.example/'), env)).text(), 'frontend');
  } finally { env.close(); }
});
test('invalid input and cross-origin mutations are rejected', async () => {
  const env = environment();
  try {
    const badSpecs = [
      { spec: { ...spec(), block: undefined } },
      { spec: { ...spec(), turbo: 'yes' } },
      { spec: { ...spec(), drivetrain: 'hovercraft' } },
      { spec: { ...spec(), transmission: { finalDrive: 9 } } },
      { spec: { ...spec(), materials: { metal: 'aluminum', plastic: 'abs', plasticShare: 80 } } },
      { spec: null }, {},
    ];
    for (const bad of badSpecs) {
      assert.equal((await worker.fetch(request('/builds', 'POST', bad), env)).status, 400);
      assert.equal((await worker.fetch(request('/simulate', 'POST', bad), env)).status, 400);
    }
    for (const name of ['', '   ', 'x'.repeat(61), null, 42]) {
      assert.equal((await worker.fetch(request('/builds', 'POST', { name, spec: spec() }), env)).status, 400);
    }
    const malformed = new Request('https://app.example/api/builds', { method: 'POST', headers: { Origin: 'https://app.example', 'Content-Type': 'application/json' }, body: '{' });
    assert.equal((await worker.fetch(malformed, env)).status, 400);
    assert.equal((await worker.fetch(new Request('https://app.example/api/simulate', { method: 'POST', headers: { Origin: 'https://app.example', 'Content-Type': 'application/json' }, body: 'x'.repeat(5000) }), env)).status, 400);
    assert.equal((await worker.fetch(request('/builds', 'POST', { name: 'Forged', spec: spec() }, 'https://evil.example'), env)).status, 403);
    assert.equal((await worker.fetch(request('/builds/1', 'DELETE', undefined, 'https://evil.example'), env)).status, 403);
    assert.deepEqual(await (await worker.fetch(request('/builds'), env)).json(), []);
  } finally { env.close(); }
});
test('the local preview accepts its forwarded origin without overriding the production origin', async () => {
  const env = environment();
  try {
    const headers = { 'Content-Type': 'application/json', Origin: 'https://p-test.eloc-cyber.com', 'X-Forwarded-Host': 'p-test.eloc-cyber.com', 'X-Forwarded-Proto': 'https' };
    const init = { method: 'POST', headers, body: JSON.stringify({ name: 'Preview build', spec: spec() }) };
    assert.equal((await worker.fetch(new Request('http://127.0.0.1:5173/api/builds', init), env)).status, 201);
    assert.equal((await worker.fetch(new Request('https://app.example/api/builds', init), env)).status, 403);
    assert.equal((await worker.fetch(new Request('http://127.0.0.1:5173/api/builds', { ...init, headers: { ...headers, Origin: 'https://evil.example' } }), env)).status, 403);
  } finally { env.close(); }
});
test('plastic content trades reliability and price exactly as advertised', () => {
  const share = 50;
  const plain = simulate(spec({ fuel: 'premium' })).stats;
  const blended = simulate(spec({ fuel: 'premium', materials: { metal: 'aluminum', plastic: 'abs', plasticShare: share } })).stats;
  assert.equal(plain.reliability, 100);
  assert.equal(blended.reliability, Math.round(100 - share * 0.15));
  const inline = ARRANGEMENTS.find((entry) => entry.id === 'inline');
  const part = (key, id) => CATALOG[key].find((entry) => entry.id === id);
  const metal = METALS.find((entry) => entry.id === 'aluminum');
  const plastic = PLASTICS.find((entry) => entry.id === 'abs');
  const structure = inline.costPerCylinder * 4 + part('head', 'stock-8v').cost;
  const extras = part('pistons', 'cast-std').cost * 4 + part('induction', 'na').cost
    + part('exhaust', 'stock').cost + part('boltPattern', '5x100').cost;
  const blend = metal.costFactor + (plastic.costFactor - metal.costFactor) * share / 100;
  assert.equal(plain.cost, Math.round(structure * metal.costFactor + extras));
  assert.equal(blended.cost, Math.round((structure * blend + extras) * (1 - share * 0.002)));
  assert.ok(blended.weight < plain.weight);
});
test('the catalog limits hold together: 16 cylinders of 1.0 L still simulates', () => {
  const stats = simulate(spec({
    block: { arrangement: 'v', displacement: 'monster', cylinders: 16 },
    pistons: 'race', camshaft: 'wild', head: 'cnc-ported',
    induction: { id: 'turbo-sequential', psi: 29 },
    fuel: 'e85',
  })).stats;
  assert.equal(stats.displacement, 16);
  assert.ok(stats.power > 500);
  assert.ok(stats.reliability >= 5 && stats.reliability <= 100);
  assert.equal(CATALOG.drivetrain.every((part) => part.grip > 0), true);
  assert.equal(CATALOG.boltPattern.every((part) => part.torqueRating > 0), true);
});
test('every material pair and piston blend simulates cleanly', () => {
  for (const metal of ['cast-iron', 'cgi', 'aluminum', 'alusil', 'magnesium', 'titanium']) {
    for (const plastic of ['abs', 'grp', 'nylon', 'phenolic', 'kevlar', 'carbon']) {
      const stats = simulate(spec({
        pistons: 'hypereutectic', head: 'dohc-24v',
        materials: { metal, plastic, plasticShare: 25 },
      })).stats;
      assert.ok(stats.reliability >= 5 && stats.reliability <= 100, metal + '/' + plastic);
      assert.ok(stats.weight > 0 && stats.cost > 0, metal + '/' + plastic);
    }
  }
});
