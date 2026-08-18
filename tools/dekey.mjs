// Removes a logo's baked-in background plate.
//
// Five of the client files ship as a solid rectangle with the mark sitting on
// it — KTM on orange, three others on white. That was invisible while every
// logo sat on a white chip, but the chips are gone and the marks now sit
// straight on the page, so the plate reads as a box drawn around the logo.
//
// Pure function over an RGBA buffer so it can be tested without touching disk.

const OPAQUE = 200;      // alpha above this counts as "not already transparent"
const HARD = 34;         // within this of the seed colour: definitely background
const SOFT = 78;         // between HARD and SOFT: anti-aliased fringe, faded out
const MAX_CLEAR = 0.93;  // clearing more than this means the mark IS the field

/** True when the border ring is opaque and near-uniform — i.e. there is a plate. */
export function hasPlate(data, w, h) {
  const seed = [data[0], data[1], data[2]];
  let opaque = 0, uniform = 0, n = 0;
  const check = (x, y) => {
    const i = (y * w + x) * 4;
    n += 1;
    if (data[i + 3] > OPAQUE) opaque += 1;
    if (Math.abs(data[i] - seed[0]) <= HARD && Math.abs(data[i + 1] - seed[1]) <= HARD
      && Math.abs(data[i + 2] - seed[2]) <= HARD) uniform += 1;
  };
  for (let x = 0; x < w; x += 1) { check(x, 0); check(x, h - 1); }
  for (let y = 0; y < h; y += 1) { check(0, y); check(w - 1, y); }

  // Uniformity across the whole ring is too strict on its own: the Haseeb mark
  // is a circle that touches all four edges, so only 55% of its border is
  // plate. Agreement between the four corners is the stronger signal — artwork
  // that genuinely runs to the edge does not usually land the same colour in
  // all four of them.
  const corner = (x, y) => { const i = (y * w + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  const corners = [corner(0, 0), corner(w - 1, 0), corner(0, h - 1), corner(w - 1, h - 1)];
  const cornersAgree = corners.every((c) =>
    c.every((v, k) => Math.abs(v - seed[k]) <= HARD));

  return opaque / n >= 0.9 && cornersAgree && uniform / n >= 0.45;
}

/**
 * Clears the plate in place. Fills inward from the border only, so white
 * enclosed *inside* a mark — the shield in the Ashok Missions crest, say —
 * is never touched.
 * Returns the fraction cleared, or null if it declined to act.
 */
export function dekey(data, w, h) {
  if (!hasPlate(data, w, h)) return null;
  const seed = [data[0], data[1], data[2]];
  const dist = (i) => Math.max(
    Math.abs(data[i] - seed[0]), Math.abs(data[i + 1] - seed[1]), Math.abs(data[i + 2] - seed[2]));

  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x += 1) { stack.push(x, 0, x, h - 1); }
  for (let y = 0; y < h; y += 1) { stack.push(0, y, w - 1, y); }
  let cleared = 0;
  while (stack.length) {
    const y = stack.pop(), x = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const p = y * w + x;
    if (seen[p]) continue;
    if (dist(p * 4) > HARD) continue;
    seen[p] = 1; cleared += 1;
    stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }
  if (cleared / (w * h) > MAX_CLEAR) return null;

  // Feather: a pixel touching the cleared region that is still close to the
  // seed colour is anti-aliasing between mark and plate. Left opaque it shows
  // as a halo in the plate's colour — orange fringing every KTM letter.
  const alpha = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = y * w + x;
      if (seen[p]) { alpha[p] = 0; continue; }
      const touches = (x > 0 && seen[p - 1]) || (x < w - 1 && seen[p + 1])
        || (y > 0 && seen[p - w]) || (y < h - 1 && seen[p + w]);
      if (!touches) continue;
      const d = dist(p * 4);
      if (d < SOFT) alpha[p] = Math.round(Math.max(0, (d - HARD) / (SOFT - HARD)) * 255);
    }
  }
  for (let p = 0; p < w * h; p += 1) {
    if (alpha[p] < 255) data[p * 4 + 3] = Math.min(data[p * 4 + 3], alpha[p]);
  }
  return cleared / (w * h);
}
