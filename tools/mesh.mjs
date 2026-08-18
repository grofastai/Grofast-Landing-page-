// A "signal mesh": nodes on a jittered grid, joined to their near neighbours.
// It is the one piece of ornament on the page that argues for what Grofast
// does — a network being wired up — rather than just filling space.
//
// Deterministic by seed, like the torn and cloud edges, so the SVG in the page
// never churns between builds and can be diffed.
export function mesh(seed = 91731) {
  let s = seed;
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;

  const W = 1440, H = 420;
  const COLS = 13, ROWS = 5;
  const nodes = [];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      // Jitter is wide enough that no row or column reads as a straight line,
      // but bounded so the mesh stays evenly dense.
      const x = (c + 0.5) * (W / COLS) + (rnd() - 0.5) * (W / COLS) * 0.72;
      const y = (r + 0.5) * (H / ROWS) + (rnd() - 0.5) * (H / ROWS) * 0.68;
      nodes.push({ x, y, r: 1.6 + rnd() * 2.2, hot: rnd() < 0.16 });
    }
  }

  // Only near neighbours connect. A full graph turns to mush; a distance cap
  // leaves visible constellations with air between them.
  const LINK = 178;
  const edges = [];
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
      const d = Math.hypot(dx, dy);
      if (d > LINK) continue;
      edges.push({ a: i, b: j, o: (1 - d / LINK) * 0.5 });
    }
  }

  const n2 = (v) => v.toFixed(1);
  const lines = edges.map((e) =>
    `<line x1="${n2(nodes[e.a].x)}" y1="${n2(nodes[e.a].y)}" x2="${n2(nodes[e.b].x)}" y2="${n2(nodes[e.b].y)}" opacity="${e.o.toFixed(3)}"/>`
  ).join('');

  const dots = nodes.map((n, i) =>
    `<circle cx="${n2(n.x)}" cy="${n2(n.y)}" r="${n.r.toFixed(2)}"${n.hot ? ' class="mesh__hot" style="animation-delay:' + (i % 11 * 0.42).toFixed(2) + 's"' : ''}/>`
  ).join('');

  return [
    `<svg class="mesh" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">`,
    `<g class="mesh__links">${lines}</g>`,
    `<g class="mesh__nodes">${dots}</g>`,
    '</svg>',
  ].join('');
}
