// A torn-paper edge between bands. Irregular by design — a regular zigzag reads
// as a chevron pattern, not a tear.
const PEAKS = [
  [0, 26], [58, 12], [104, 30], [163, 16], [212, 34], [268, 9], [330, 27],
  [386, 15], [441, 32], [498, 11], [556, 29], [612, 18], [668, 35], [727, 13],
  [781, 28], [840, 10], [896, 31], [953, 17], [1011, 33], [1068, 12], [1124, 27],
  [1183, 15], [1238, 34], [1296, 11], [1352, 25], [1400, 16], [1440, 30],
];

export function tear(direction = 'down') {
  const pts = PEAKS.map(([x, y]) => `L${x},${direction === 'down' ? y : 40 - y}`).join(' ');
  const d = direction === 'down'
    ? `M0,0 ${pts} L1440,0 Z`
    : `M0,40 ${pts} L1440,40 Z`;
  return `<svg class="tear tear--${direction}" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
