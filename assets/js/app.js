import { sectionProgress } from './lib/progress.js';
import { countAt, formatCount } from './lib/counter.js';
import { arcPoints } from './lib/chart.js';

document.documentElement.classList.add('js');

const FROM = 1000;
const TO = 27000;
const BEATS = 7;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const section = document.getElementById('act-videos');
const counter = document.getElementById('counter');
const beats = [...document.querySelectorAll('.beat')];

const canvas = document.getElementById('arc');
const ctx = canvas ? canvas.getContext('2d') : null;

// Cached backing-store size so the animation loop never reallocates the
// canvas (and never re-reads layout) unless the CSS size or DPR actually
// changed — that reallocation and the layout read are only needed on
// resize, not on every scroll-driven frame.
let boxW = 0;
let boxH = 0;
let boxDpr = 0;

/** Re-measure the canvas's CSS box and match the backing store to it ×
 *  DPR, but only touch canvas.width/height (which reallocates the
 *  backing store) when the size or DPR actually changed. */
function syncCanvasSize() {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === boxW && h === boxH && dpr === boxDpr) return;
  boxW = w;
  boxH = h;
  boxDpr = dpr;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawArc(p) {
  if (!ctx) return;
  ctx.clearRect(0, 0, boxW, boxH);

  const pts = arcPoints({
    from: FROM, to: TO, steps: BEATS, progress: p,
    width: boxW, height: boxH, padding: 12,
  });
  if (pts.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const pt of pts.slice(1)) ctx.lineTo(pt.x, pt.y);
  ctx.strokeStyle = '#E00000';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  const tip = pts[pts.length - 1];
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#E00000';
  ctx.fill();
}

// Content is already correct in the HTML; with reduced motion we leave it alone.
if (!reduced && section && counter) {
  document.querySelector('.beats')?.classList.add('is-live');

  let ticking = false;

  const render = () => {
    ticking = false;

    // Read all layout geometry first — including the canvas's CSS box —
    // before any DOM write below invalidates layout and forces a second
    // synchronous reflow this frame.
    const top = section.offsetTop;
    const scrollable = section.offsetHeight - window.innerHeight;
    syncCanvasSize();

    const p = sectionProgress(window.scrollY, top, scrollable);

    counter.textContent = formatCount(countAt(p, FROM, TO));

    const reached = Math.round(p * BEATS);
    beats.forEach((el, i) => el.classList.toggle('is-on', i < reached));

    drawArc(p);
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(render);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  render();
} else if (canvas) {
  // Reduced motion: render the finished arc once. No loop, no listeners.
  syncCanvasSize();
  drawArc(1);
}
