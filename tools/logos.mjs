// Resolves a client to its logo file by NAME, so replacing the image in
// IMAGES/MAIN BRANDS and re-running the build updates every place it appears —
// hero, carousel and brand page — with no code change.
import { readdirSync, existsSync } from 'node:fs';

const DIR = 'assets/img/main';

/** "MANOHAR & CO .png" and "manohar-and-co" both reduce to the same key. */
export const key = (s) => String(s)
  .replace(/\.[a-z0-9]+$/i, '')
  .replace(/&/g, ' and ')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [];
const byKey = new Map(files.map((f) => [key(f), f]));

/**
 * Look a logo up by any of the names a client is known by. Returns the path
 * relative to the site root, or null when we hold no file for it — callers
 * fall back to a monogram rather than borrowing another brand's mark.
 */
export function logoFor(...names) {
  for (const n of names) {
    if (!n) continue;
    const hit = byKey.get(key(n));
    if (hit) return 'assets/img/main/' + hit;
  }
  return null;
}

export const availableLogos = () => [...byKey.keys()].sort();
