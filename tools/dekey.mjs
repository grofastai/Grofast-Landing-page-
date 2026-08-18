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

  for (let p = 0; p < w * h; p += 1) if (seen[p]) data[p * 4 + 3] = 0;
  feather(data, w, h, seed, (p) => seen[p] === 1);
  return cleared / (w * h);
}

/**
 * A pixel touching the cleared region that is still close to the plate colour
 * is anti-aliasing between mark and plate. Left opaque it shows as a halo in
 * the plate's colour — orange fringing every letter of the KTM wordmark. Its
 * alpha drops in proportion to how far it has travelled from that colour.
 */
function feather(data, w, h, seed, isCleared) {
  const dist = (p) => Math.max(
    Math.abs(data[p * 4] - seed[0]), Math.abs(data[p * 4 + 1] - seed[1]),
    Math.abs(data[p * 4 + 2] - seed[2]));
  const alpha = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = y * w + x;
      if (isCleared(p)) continue;
      const touches = (x > 0 && isCleared(p - 1)) || (x < w - 1 && isCleared(p + 1))
        || (y > 0 && isCleared(p - w)) || (y < h - 1 && isCleared(p + w));
      if (!touches) continue;
      const d = dist(p);
      if (d < SOFT) alpha[p] = Math.round(Math.max(0, (d - HARD) / (SOFT - HARD)) * 255);
    }
  }
  for (let p = 0; p < w * h; p += 1) {
    if (alpha[p] < 255) data[p * 4 + 3] = Math.min(data[p * 4 + 3], alpha[p]);
  }
}

/**
 * Second strategy: a plate that does not reach the image border, sitting in a
 * field of transparency — Renault and Triumph on white, Chetak on cyan. The
 * border fill above cannot reach those, because it stops at the first opaque
 * pixel.
 *
 * So: flood the transparency in from the border and collect the opaque pixels
 * it washes up against. If that shore is nearly all one colour, it is the edge
 * of a plate, and the plate can be filled from there.
 *
 * The guard that matters is shape. A logo that is simply a solid disc — the
 * Revolt roundel, the SVV circle — also presents a uniform shore, and filling
 * from it would erase the mark itself. A plate is a rectangle, so the test is
 * whether its bounding box is opaque nearly everywhere: a rectangle fills its
 * own box completely, a circle covers about 78% of it.
 */
export function dekeyInset(data, w, h) {
  const clearAt = (p) => data[p * 4 + 3] <= 40;
  const outside = new Uint8Array(w * h);
  const shore = [];
  const stack = [];
  for (let x = 0; x < w; x += 1) { stack.push(x, 0, x, h - 1); }
  for (let y = 0; y < h; y += 1) { stack.push(0, y, w - 1, y); }
  while (stack.length) {
    const y = stack.pop(), x = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const p = y * w + x;
    if (outside[p]) continue;
    if (!clearAt(p)) { shore.push(p); continue; }
    outside[p] = 1;
    stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }
  if (shore.length < 24) return null;

  const bucket = (p) => `${data[p * 4] >> 3},${data[p * 4 + 1] >> 3},${data[p * 4 + 2] >> 3}`;
  const counts = new Map();
  for (const p of shore) counts.set(bucket(p), (counts.get(bucket(p)) || 0) + 1);
  const [key, n] = [...counts].sort((a, b) => b[1] - a[1])[0];
  if (n / shore.length < 0.7) return null;
  const seed = key.split(',').map((v) => Number(v) * 8 + 4);

  const near = (p) => Math.abs(data[p * 4] - seed[0]) <= HARD
    && Math.abs(data[p * 4 + 1] - seed[1]) <= HARD && Math.abs(data[p * 4 + 2] - seed[2]) <= HARD;
  const plate = new Uint8Array(w * h);
  let cleared = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (const p of shore) if (near(p)) stack.push(p % w, Math.floor(p / w));
  while (stack.length) {
    const y = stack.pop(), x = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const p = y * w + x;
    if (plate[p] || clearAt(p) || !near(p)) continue;
    plate[p] = 1; cleared += 1;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
    stack.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }
  if (x1 < 0) return null;

  let opaque = 0, box = 0;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) { box += 1; if (!clearAt(y * w + x)) opaque += 1; }
  }
  if (opaque / box < 0.96) return null;          // a shape, not a plate
  if (cleared / (w * h) > MAX_CLEAR) return null;

  for (let p = 0; p < w * h; p += 1) {
    if (!plate[p]) continue;
    data[p * 4 + 3] = 0;
  }
  feather(data, w, h, seed, (p) => data[p * 4 + 3] === 0);
  return cleared / (w * h);
}
