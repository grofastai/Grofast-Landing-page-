// Resolves a client to its logo file by NAME, tolerating the spelling drift that
// real folders always have: "MAHENDRA.png" finds "Mahindra Dealership",
// "GRAND SLAM.png" finds "Grandslam School", "TVS CHINNASAMMY" finds
// "TVS Chinnasamy".
//
// A wrong logo on a named business is worse than no logo, so a match must clear
// a confidence bar; anything below it is reported at build time and left as a
// monogram rather than guessed.
import { readdirSync, existsSync } from 'node:fs';

const DIR = 'assets/img/main';
const ACCEPT = 0.82;        // below this we decline rather than risk a mispairing

/** Lowercase, strip punctuation, collapse whitespace. */
export const norm = (s) => String(s)
  .replace(/\.[a-z0-9]+$/i, '')
  .replace(/&/g, ' and ')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const squash = (s) => norm(s).replace(/ /g, '');

/** Words that carry no identity and would otherwise inflate a match. */
const NOISE = new Set(['the', 'and', 'co', 'shop', 'store', 'dealership', 'dealer',
  'cars', 'car', 'india', 'official', 'pvt', 'ltd', 'hosur', 'krishnagiri']);

const tokens = (s) => norm(s).split(' ').filter((t) => t && !NOISE.has(t));

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length || !b.length) return Math.max(a.length, b.length);
  let prev = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

/** 0..1 confidence that a file name and a client name are the same brand. */
export function score(fileName, clientName) {
  const f = squash(fileName), c = squash(clientName);
  if (!f || !c) return 0;
  if (f === c) return 1;

  // One name contained in the other — "grandslam" inside "grandslamschool".
  // Requires a real stem so "kb" does not swallow everything.
  const [short, long] = f.length <= c.length ? [f, c] : [c, f];
  if (short.length >= 4 && long.includes(short)) return 0.95;

  // Every meaningful word of one appears in the other, in any order — and a
  // word may be misspelled, which is the common case: MAHENDRA vs Mahindra.
  const near = (t, u) => {
    if (t === u) return true;
    if (t.length >= 4 && u.includes(t)) return true;
    if (u.length >= 4 && t.includes(u)) return true;
    const m = Math.max(t.length, u.length);
    return m >= 5 && 1 - levenshtein(t, u) / m >= 0.75;
  };
  const ft = tokens(fileName), ct = tokens(clientName);
  if (ft.length && ct.length) {
    const [sm, lg] = ft.length <= ct.length ? [ft, ct] : [ct, ft];
    if (sm.every((t) => lg.some((u) => near(t, u)))) return 0.9;
  }

  // Typo tolerance, on longer strings only — short names are too easy to
  // collide by accident.
  const maxLen = Math.max(f.length, c.length);
  if (maxLen >= 6) {
    const ratio = 1 - levenshtein(f, c) / maxLen;
    if (ratio >= ACCEPT) return ratio;
  }
  return 0;
}

const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [];

/**
 * Best logo for any of the names a client goes by, with the confidence and the
 * runner-up so the build can flag a close call.
 */
export function resolve(...names) {
  let best = { file: null, score: 0, name: null }, second = 0;
  for (const file of files) {
    for (const n of names) {
      if (!n) continue;
      const s = score(file, n);
      if (s > best.score) { second = best.score; best = { file, score: s, name: n }; }
      else if (s > second) second = s;
    }
  }
  return best.score >= ACCEPT
    ? { path: 'assets/img/main/' + best.file, ...best, second }
    : { path: null, ...best, second };
}

export function logoFor(...names) {
  return resolve(...names).path;
}

export const availableLogos = () => files.map((f) => norm(f)).sort();
export const allFiles = () => [...files];
