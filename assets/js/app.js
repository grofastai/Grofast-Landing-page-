import { sectionProgress } from './lib/progress.js';
import { countAt, formatCount } from './lib/counter.js';

const FROM = 1000;
const TO = 27000;
const BEATS = 7;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const section = document.getElementById('act-videos');
const counter = document.getElementById('counter');
const beats = [...document.querySelectorAll('.beat')];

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
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(render);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  render();
}
