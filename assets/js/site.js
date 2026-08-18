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

// Marquee spotlight: a logo returns to full colour as it crosses the middle of
// the screen and desaturates again on the way out.
//
// This cannot be done in CSS — it depends on each logo's live position, which
// the animation changes every frame. Reads are batched before any write so the
// loop never forces a second layout, and values are quantised so most frames
// touch no styles at all.
//
// The loop is gated on visibility: measuring 74 images every frame while the
// strip is scrolled off-screen, or while the tab is in the background, is pure
// battery drain for something nobody can see.
const marqueeRow = document.querySelector('.marquee__row');
if (marqueeRow && !reduced) {
  const items = [...marqueeRow.querySelectorAll('.marquee__item img')];
  const state = new WeakMap();
  const BAND = 0.24;            // half-width of the colour zone, as a share of the viewport
  let onScreen = false;
  let running = false;

  const paint = () => {
    if (!onScreen || document.hidden) { running = false; return; }
    const mid = window.innerWidth / 2;
    const reach = window.innerWidth * BAND;
    const measured = items.map((el) => {
      const r = el.getBoundingClientRect();
      if (r.right < -80 || r.left > window.innerWidth + 80) return null;   // off-screen
      return { el, d: Math.abs(r.left + r.width / 2 - mid) };
    });
    for (const m of measured) {
      if (!m) continue;
      const t = Math.max(0, 1 - m.d / reach);          // 1 dead centre, 0 outside the band
      const step = Math.round(t * 12) / 12;            // quantised: skip no-op writes
      if (state.get(m.el) === step) continue;
      state.set(m.el, step);
      m.el.style.filter = `grayscale(${(1 - step).toFixed(2)}) brightness(${(1 + 0.9 * (1 - step)).toFixed(2)}) contrast(${(1 - 0.15 * (1 - step)).toFixed(2)})`;
      m.el.style.opacity = (0.55 + 0.45 * step).toFixed(2);
      m.el.style.transform = `scale(${(1 + 0.16 * step).toFixed(3)})`;
    }
    requestAnimationFrame(paint);
  };

  const start = () => {
    if (running || !onScreen || document.hidden) return;
    running = true;
    requestAnimationFrame(paint);
  };

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
      start();
    }, { rootMargin: '120px 0px' }).observe(marqueeRow);
  } else {
    onScreen = true;                                    // no observer: just run
  }
  document.addEventListener('visibilitychange', start);
  start();
  marqueeRow.classList.add('is-spotlit');
}
