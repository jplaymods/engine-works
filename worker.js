import { SLOTS, CATALOG, ARRANGEMENTS, DISPLACEMENTS, BLOCK_LIMITS, TRANSMISSION_LIMITS, MATERIAL_LIMITS, METALS, PLASTICS } from './game/parts.mjs';
import { validateSpec, simulate } from './game/rules.mjs';

const json = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
class InputError extends Error {}

function appOrigin(request) {
  const url = new URL(request.url);
  // VCC preserves the public preview host when forwarding to local Wrangler.
  const host = request.headers.get('X-Forwarded-Host');
  if (url.protocol === 'http:' && ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(url.hostname)
      && request.headers.get('X-Forwarded-Proto') === 'https' && host && /^[a-z0-9.-]+$/i.test(host)) return 'https://' + host;
  return url.origin;
}

async function body(request) {
  if (!request.headers.get('Content-Type')?.includes('application/json')) throw new InputError('Send JSON.');
  const reader = request.body?.getReader();
  if (!reader) throw new InputError('Request body required.');
  const chunks = []; let size = 0;
  while (true) {
    const { done, value } = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 4096) { await reader.cancel(); throw new InputError('Request too large.'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  let data;
  try { data = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new InputError('Send valid JSON.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new InputError('Send a JSON object.');
  return data;
}

function readSpec(data) {
  if (!data || typeof data.spec !== 'object' || data.spec === null || Array.isArray(data.spec)) throw new InputError('Send a build spec object.');
  const issues = validateSpec(data.spec);
  if (issues.length) throw new InputError(issues[0]);
  return Object.fromEntries(SLOTS.map(({ key }) => {
    const value = data.spec[key];
    if (key === 'block' && value && typeof value === 'object') {
      return [key, { arrangement: String(value.arrangement), displacement: String(value.displacement), cylinders: Number(value.cylinders) }];
    }
    if (key === 'induction' && value && typeof value === 'object') {
      return [key, { id: String(value.id), psi: Number(value.psi) || 0 }];
    }
    if (key === 'transmission' && value && typeof value === 'object') {
      return [key, { finalDrive: Number(value.finalDrive) }];
    }
    if (key === 'materials' && value && typeof value === 'object') {
      return [key, { metal: String(value.metal), plastic: String(value.plastic), plasticShare: Number(value.plasticShare) }];
    }
    return [key, String(value)];
  }));
}

function readName(data) {
  if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 60) throw new InputError('Name your engine in 60 characters or fewer.');
  return data.name.trim();
}

function parseRow(row) {
  try { return { ...row, spec: JSON.parse(row.spec) }; } catch { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('Origin') !== appOrigin(request)) {
        return json({ error: 'Invalid request origin.' }, 403);
      }
      if (url.pathname === '/api/health' && request.method === 'GET') {
        await env.DB.prepare('SELECT id FROM engine_builds LIMIT 1').first();
        return json({ ok: true, database: 'connected' });
      }
      if (url.pathname === '/api/catalog' && request.method === 'GET') {
        return json({
          slots: SLOTS, catalog: CATALOG, arrangements: ARRANGEMENTS, displacements: DISPLACEMENTS,
          blockLimits: BLOCK_LIMITS, metals: METALS, plastics: PLASTICS,
          transmissionLimits: TRANSMISSION_LIMITS, materialLimits: MATERIAL_LIMITS,
        });
      }
      if (url.pathname === '/api/simulate' && request.method === 'POST') {
        const spec = readSpec(await body(request));
        return json(simulate(spec));
      }
      if (url.pathname === '/api/builds' && request.method === 'GET') {
        const rows = (await env.DB.prepare('SELECT id,name,spec,power,torque,weight,reliability,score,created_at FROM engine_builds ORDER BY score DESC, id DESC LIMIT 100').all()).results;
        return json(rows.map(parseRow).filter(Boolean));
      }
      if (url.pathname === '/api/builds' && request.method === 'POST') {
        const data = await body(request);
        const name = readName(data);
        const spec = readSpec(data);
        const { stats } = simulate(spec);
        const result = await env.DB.prepare('INSERT INTO engine_builds(name,spec,power,torque,weight,reliability,score) VALUES(?,?,?,?,?,?,?)')
          .bind(name, JSON.stringify(spec), stats.power, stats.torque, stats.weight, stats.reliability, stats.score).run();
        return json({ id: result.meta.last_row_id, name, spec, ...stats }, 201);
      }
      const build = /^\/api\/builds\/(\d+)$/.exec(url.pathname);
      if (build && request.method === 'DELETE') {
        const result = await env.DB.prepare('DELETE FROM engine_builds WHERE id=?').bind(Number(build[1])).run();
        return result.meta.changes ? json({ ok: true }) : json({ error: 'Build not found.' }, 404);
      }
      return json({ error: 'Not found.' }, 404);
    } catch (error) {
      if (error instanceof InputError) return json({ error: error.message }, 400);
      console.error('Request failed', error instanceof Error ? error.message : 'Unknown error');
      return json({ error: 'The request could not be completed. Check the site logs.' }, 500);
    }
  },
};
