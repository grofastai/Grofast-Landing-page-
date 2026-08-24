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
import { timingSafeEqual } from 'node:crypto';

const KEY = 'followers.json';
const MAX_BODY = 20_000; // a few hundred bytes in practice; anything larger is not ours

// Guess limiting. Held in memory, so it is per running instance rather than
// global — a determined attacker with enough parallel requests could get more
// attempts than this suggests. It is the long password that makes guessing
// hopeless; this stops the casual case and makes the noisy one slow.
const LIMIT = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const WRONG_DELAY_MS = 1000;
const failures = new Map();

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function whoIs(req) {
  const fwd = req.headers['x-forwarded-for'];
  return (Array.isArray(fwd) ? fwd[0] : String(fwd || '')).split(',')[0].trim() || 'unknown';
}

function lockedFor(who) {
  const f = failures.get(who);
  if (!f) return 0;
  if (Date.now() - f.at > LOCKOUT_MS) { failures.delete(who); return 0; }
  return f.count >= LIMIT ? Math.ceil((LOCKOUT_MS - (Date.now() - f.at)) / 60000) : 0;
}

/** Compares without leaking how much of the password matched. */
function same(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  if (x.length !== y.length) return false;
  return timingSafeEqual(x, y);
}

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

      const who = whoIs(req);
      const minutes = lockedFor(who);
      if (minutes) {
        return res.status(429).json({
          error: 'Too many wrong passwords. Try again in ' + minutes + ' minute' + (minutes === 1 ? '' : 's') + '.',
        });
      }

      if (!same(req.headers['x-edit-password'], expected)) {
        const f = failures.get(who) || { count: 0, at: Date.now() };
        failures.set(who, { count: f.count + 1, at: Date.now() });
        await wait(WRONG_DELAY_MS);
        const left = LIMIT - (f.count + 1);
        return res.status(401).json({
          error: left > 0 ? 'Wrong password. ' + left + ' attempt' + (left === 1 ? '' : 's') + ' left.'
                          : 'Wrong password. Locked for 15 minutes.',
        });
      }
      failures.delete(who);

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
        // The blob itself is never cached. Caching lives one layer up, on this
        // function's response, and stacking the two meant a save could take two
        // minutes to appear rather than the one the edit page promises.
        cacheControlMaxAge: 0,
      });
      return res.status(200).json({ ok: true, saved: Object.keys(saved).length });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ error: String(err && err.message ? err.message : err) });
  }
}
