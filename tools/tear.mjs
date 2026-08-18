// A torn-paper edge between bands.
//
// The first attempt spaced its points evenly and alternated their depth, which
// renders as a sawtooth — a regular chevron pattern, not a rip. Real torn paper
// is mostly shallow, unevenly spaced, and occasionally takes a deeper bite. The
// points below are generated from a fixed seed so the edge is organic but
// identical on every build (and so both tears on a page can differ).
function makePoints(seed) {
  let s = seed;
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const W = 1440;
  const pts = [];
  let x = 0;
  while (x < W) {
    const step = rnd() < 0.18 ? 34 + rnd() * 46 : 7 + rnd() * 21;  // mostly short runs
    x = Math.min(W, x + step);
    const deep = rnd() < 0.14;
    const y = deep ? 20 + rnd() * 14 : 4 + rnd() * 13;             // biased shallow
    pts.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  }
  if (pts[pts.length - 1][0] < W) pts.push([W, 6 + rnd() * 10]);
  return pts;
}

const SEEDS = { down: 20260818, up: 98713311 };

export function tear(direction = 'down') {
  const pts = makePoints(SEEDS[direction] ?? SEEDS.down)
    .map(([x, y]) => `L${x},${direction === 'down' ? y : 40 - y}`)
    .join(' ');
  const d = direction === 'down'
    ? `M0,0 L0,${8} ${pts} L1440,0 Z`
    : `M0,40 L0,${32} ${pts} L1440,40 Z`;
  return `<svg class="tear tear--${direction}" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
