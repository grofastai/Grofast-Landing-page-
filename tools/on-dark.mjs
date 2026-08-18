// The client strip runs on black. Six of the thirty-eight marks are drawn in
// black or dark grey on transparency, so there they are invisible — which is
// what made the strip look broken in the first place.
//
// Inverting every logo would throw away the colour the brands are drawn in.
// Inverting only the marks that have no colour to lose costs nothing: a
// greyscale wordmark reads the same in white as in black.

const SAT = 0.20;     // above this the mark has colour worth keeping
const BRIGHT = 0.25;  // above this some of the mark already reads on black

/** Mean saturation and the share of pixels light enough to show on black. */
export function measure(data, w, h) {
  let sat = 0, bright = 0, n = 0;
  for (let p = 0; p < w * h; p += 1) {
    const i = p * 4;
    if (data[i + 3] < 128) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    sat += max ? (max - min) / max : 0;
    if (0.2126 * r + 0.7152 * g + 0.0722 * b > 128) bright += 1;
    n += 1;
  }
  return n ? { sat: sat / n, bright: bright / n, n } : { sat: 0, bright: 0, n: 0 };
}

/** True for a mark that is effectively greyscale and too dark to read on black. */
export function needsLightening(data, w, h) {
  const { sat, bright, n } = measure(data, w, h);
  return n > 0 && sat < SAT && bright < BRIGHT;
}

/**
 * Inverts the mark in place, alpha untouched. Only ever called on greyscale
 * artwork, where a per-channel inversion is a lightness flip and nothing else:
 * black becomes white, a silver gradient becomes a light one.
 */
export function lightenForDark(data, w, h) {
  if (!needsLightening(data, w, h)) return false;
  for (let p = 0; p < w * h; p += 1) {
    const i = p * 4;
    if (data[i + 3] === 0) continue;
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
  return true;
}
