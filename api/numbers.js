// Follower figures, editable from /edit without touching code or git.
//
// GET  → the saved figures, or {} if none have been saved yet.
// POST → saves them. Requires the password in EDIT_PASSWORD.
//
// The site does not depend on this. Every number is also written into the HTML
// at build time from tools/brands.mjs, and the page only overwrites a card when
// this returns a fresher figure for it. If the store is empty, unreachable, or
// this function is removed entirely, the cards still show what they show now.
import { put, get } from '@vercel/blob';

const KEY = 'followers.json';
const MAX_BODY = 20_000; // a few hundred bytes in practice; anything larger is not ours

// The store is private, so the figures are read back through the SDK rather
// than from a public URL. get() returns null when nothing has been saved yet.
async function read() {
  const blob = await get(KEY, { access: 'private' });
  if (!blob || blob.statusCode !== 200 || !blob.stream) return {};
  const chunks = [];
  for await (const chunk of blob.stream) chunks.push(Buffer.from(chunk));
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

/** Numbers only, and short ones: this is what ends up on the public page. */
function clean(body) {
  const out = {};
  for (const [slug, value] of Object.entries(body || {})) {
    if (!/^[a-z0-9-]{1,60}$/.test(slug) || !value || typeof value !== 'object') continue;
    const before = String(value.before ?? '').trim().slice(0, 20);
    const now = String(value.now ?? '').trim().slice(0, 20);
    const asOf = String(value.asOf ?? '').trim().slice(0, 24);
    // A figure has to look like a figure. Free text here would land on the
    // homepage as a claim about a client.
    const ok = (v) => v === '' || /^[0-9][0-9,. ]*[KMkm+]?\+?$/.test(v);
    if (!ok(before) || !ok(now)) continue;
    if (!before && !now) continue;
    out[slug] = { before, now, asOf };
  }
  return out;
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const data = await read();
      // A minute of edge cache: the numbers change a few times a year, and a
      // busy day should not mean a blob read per visitor.
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600');
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const expected = process.env.EDIT_PASSWORD;
      if (!expected) return res.status(500).json({ error: 'No password is configured on the server.' });

      const supplied = req.headers['x-edit-password'];
      if (supplied !== expected) return res.status(401).json({ error: 'Wrong password.' });

      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (JSON.stringify(body || {}).length > MAX_BODY) {
        return res.status(413).json({ error: 'Too much data.' });
      }

      const saved = clean(body);
      await put(KEY, JSON.stringify(saved), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
        cacheControlMaxAge: 60,
      });
      return res.status(200).json({ ok: true, saved: Object.keys(saved).length });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ error: String(err && err.message ? err.message : err) });
  }
}
