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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('Origin') !== appOrigin(request)) {
        return json({ error: 'Invalid request origin.' }, 403);
      }
      if (url.pathname === '/api/health' && request.method === 'GET') {
        await env.DB.prepare('SELECT id FROM ideas LIMIT 1').first();
        return json({ ok: true, database: 'connected' });
      }
      if (url.pathname === '/api/ideas' && request.method === 'GET') {
        return json((await env.DB.prepare('SELECT id,text,created_at FROM ideas ORDER BY id DESC LIMIT 100').all()).results);
      }
      if (url.pathname === '/api/ideas' && request.method === 'POST') {
        const { text } = await body(request);
        if (typeof text !== 'string' || !text.trim() || text.length > 200) return json({ error: 'Write an idea under 200 characters.' }, 400);
        await env.DB.prepare('INSERT INTO ideas(text) VALUES(?)').bind(text.trim()).run();
        return json({ ok: true }, 201);
      }
      const idea = /^\/api\/ideas\/(\d+)$/.exec(url.pathname);
      if (idea && request.method === 'DELETE') {
        const result = await env.DB.prepare('DELETE FROM ideas WHERE id=?').bind(Number(idea[1])).run();
        return result.meta.changes ? json({ ok: true }) : json({ error: 'Idea not found.' }, 404);
      }
      return json({ error: 'Not found.' }, 404);
    } catch (error) {
      if (error instanceof InputError) return json({ error: error.message }, 400);
      console.error('Request failed', error instanceof Error ? error.message : 'Unknown error');
      return json({ error: 'The request could not be completed. Check the site logs.' }, 500);
    }
  },
};
