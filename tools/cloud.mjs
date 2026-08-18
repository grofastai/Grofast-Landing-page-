// A cloud-shaped edge: a run of overlapping arcs of varying radius, so the
// silhouette reads as puffs rather than a repeating scallop.
export function cloud(seed = 4242) {
  let s = seed;
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const W = 1440, H = 60;
  let x = 0;
  const parts = [`M0,${H}`, `L0,${H - 12 - rnd() * 10}`];
  while (x < W) {
    const r = 26 + rnd() * 46;          // puff radius varies
    const next = Math.min(W, x + r * 1.7);
    const lift = H - (18 + rnd() * 30);  // how high this puff rises
    parts.push(`Q${((x + next) / 2).toFixed(1)},${lift.toFixed(1)} ${next.toFixed(1)},${(H - 10 - rnd() * 16).toFixed(1)}`);
    x = next;
  }
  parts.push(`L${W},${H}`, 'Z');
  return `<svg class="cloud" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${parts.join(' ')}"/></svg>`;
}
