import { sectionProgress } from './lib/progress.js';
import { countAt, formatCount } from './lib/counter.js';
import { arcPoints } from './lib/chart.js';

const FROM = 1000;
const TO = 27000;
const BEATS = 7;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const section = document.getElementById('act-videos');
const counter = document.getElementById('counter');
const beats = [...document.querySelectorAll('.beat')];

const canvas = document.getElementById('arc');
const ctx = canvas ? canvas.getContext('2d') : null;

/** Match the backing store to CSS size × DPR so the line is sharp. */
function sizeCanvas() {
  if (!canvas) return { w: 0, h: 0 };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

function drawArc(p) {
  if (!ctx) return;
  const { w, h } = sizeCanvas();
  ctx.clearRect(0, 0, w, h);

  const pts = arcPoints({
    from: FROM, to: TO, steps: BEATS, progress: p,
    width: w, height: h, padding: 12,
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
    const top = section.offsetTop;
    const scrollable = section.offsetHeight - window.innerHeight;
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
  drawArc(1);
}
