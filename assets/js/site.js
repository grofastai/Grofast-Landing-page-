// Site-wide motion: staggered reveals, figures that count up on view, and the
// scroll spine on brand pages. Everything here is enhancement only — all content
// is already in the HTML, so a failure here leaves a complete, readable page.
import { figureAt } from './lib/figure.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.documentElement.classList.add('js');

if (!reduced) {
  // Reveal on entry, staggered by position within the section.
  const revealables = [...document.querySelectorAll('.reveal')];
  if (revealables.length && 'IntersectionObserver' in window) {
    // Only now is it safe for CSS to hide them: something is guaranteed to
    // bring them back.
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const peers = [...e.target.parentElement.querySelectorAll('.reveal')];
        e.target.style.transitionDelay = Math.min(peers.indexOf(e.target), 6) * 70 + 'ms';
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    revealables.forEach((el) => io.observe(el));
  }

  // Figures count up to the value already printed in the HTML.
  const nums = [...document.querySelectorAll('[data-countup]')];
  if (nums.length && 'IntersectionObserver' in window) {
    const io2 = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io2.unobserve(e.target);
        runCountUp(e.target);
      }
    }, { threshold: 0.4 });
    nums.forEach((el) => io2.observe(el));
  }

  // Spine fills as the page scrolls.
  const fill = document.querySelector('.spine__fill');
  if (fill) {
    let ticking = false;
    const paint = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      fill.style.transform = 'scaleY(' + (max > 0 ? window.scrollY / max : 1) + ')';
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(paint); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    paint();
  }
}

/** Animate a figure from zero to the number it already displays. */
function runCountUp(el) {
  const raw = el.dataset.countup;
  const started = performance.now();
  const DURATION = 900;

  const step = (now) => {
    const t = Math.min(1, (now - started) / DURATION);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = figureAt(raw, eased);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = raw;
  };
  requestAnimationFrame(step);
}

// Carousel arrows scroll by one card width. The track is a plain overflow
// container, so touch, trackpad and keyboard all work without this — the arrows
// are an addition, which is why CSS keeps them hidden until the script runs.
const track = document.getElementById('brandtrack');
if (track) {
  const prev = document.querySelector('.carousel__nav--prev');
  const next = document.querySelector('.carousel__nav--next');
  const cardWidth = () => {
    const card = track.querySelector('.bcard');
    if (!card) return track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap || '18') || 18;
    return card.getBoundingClientRect().width + gap;
  };
  const syncArrows = () => {
    const max = track.scrollWidth - track.clientWidth;
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next) next.disabled = track.scrollLeft >= max - 2;
  };
  prev?.addEventListener('click', () => track.scrollBy({ left: -cardWidth() }));
  next?.addEventListener('click', () => track.scrollBy({ left: cardWidth() }));
  track.addEventListener('scroll', syncArrows, { passive: true });
  window.addEventListener('resize', syncArrows, { passive: true });
  syncArrows();
}

// Let visitors pause the decorative moving logo strip when they need a still page.
const marquee = document.querySelector('.marquee');
const marqueePause = document.querySelector('.marquee__pause');
marqueePause?.addEventListener('click', () => {
  const paused = marquee?.classList.toggle('is-paused');
  marqueePause.setAttribute('aria-pressed', String(Boolean(paused)));
  marqueePause.textContent = paused ? 'Resume logo motion' : 'Pause logo motion';
});
