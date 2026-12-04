import { put, list } from '@vercel/blob';

const inRange = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const score = v => Number.isInteger(v) && v >= 0 && v <= 10;

// Each result lives in its blob's file name, so listing the folder returns every result without fetching any files
const encode = r => `results/${Date.now()}-${crypto.randomUUID().slice(0, 8)}_${r.tm}_${r.tn}_${r.cm}_${r.cn}_${r.first}_${r.packet}.txt`;
function decode(pathname) {
  const [, tm, tn, cm, cn, first, packet] = pathname.slice(8, -4).split('_');
  return { tm: +tm, tn: +tn, cm: +cm, cn: +cn, first, packet: +packet };
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');

  if (req.method === 'GET') {
    const out = [];
    let cursor;
    do {
      const page = await list({ prefix: 'results/', cursor, limit: 1000 });
      for (const b of page.blobs) out.push(decode(b.pathname));
      cursor = page.hasMore ? page.cursor : null;
    } while (cursor);
    return res.status(200).json(out);
  }

  if (req.method === 'POST') {
    const b = req.body || {};
    if (!inRange(b.tm, 3, 1800) || !inRange(b.tn, 3, 1800) || !score(b.cm) || !score(b.cn))
      return res.status(400).json({ error: 'Result out of range' });
    const r = {
      tm: Math.round(b.tm * 10) / 10,
      tn: Math.round(b.tn * 10) / 10,
      cm: b.cm,
      cn: b.cn,
      first: b.first === 'music' ? 'music' : 'none',
      packet: b.packet === 2 ? 2 : 1,
    };
    await put(encode(r), '1', { access: 'public', addRandomSuffix: false, contentType: 'text/plain' });
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
