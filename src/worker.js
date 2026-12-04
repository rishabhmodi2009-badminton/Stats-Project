const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const inRange = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const score = v => Number.isInteger(v) && v >= 0 && v <= 10;

function clean(b) {
  if (!b || !inRange(b.tm, 3, 1800) || !inRange(b.tn, 3, 1800) || !score(b.cm) || !score(b.cn)) return null;
  return {
    tm: Math.round(b.tm * 10) / 10,
    tn: Math.round(b.tn * 10) / 10,
    cm: b.cm,
    cn: b.cn,
    first: b.first === 'music' ? 'music' : 'none',
    packet: b.packet === 2 ? 2 : 1,
    day: new Date().toISOString().slice(0, 10),
  };
}

async function listResults(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.RESULTS.list({ prefix: 'r:', cursor });
    for (const k of page.keys) if (k.metadata) out.push(k.metadata);
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/results') return env.ASSETS.fetch(req);

    if (req.method === 'GET') return json(await listResults(env));
    if (req.method === 'POST') {
      let body;
      try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
      const r = clean(body);
      if (!r) return json({ error: 'Result out of range' }, 400);
      await env.RESULTS.put(`r:${Date.now()}:${crypto.randomUUID().slice(0, 8)}`, '', { metadata: r });
      return json({ ok: true });
    }
    return json({ error: 'Method not allowed' }, 405);
  },
};
