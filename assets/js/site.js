// Site-wide motion: staggered reveals, figures that count up on view, and the
// scroll spine on brand pages. Everything here is enhancement only — all content
// is already in the HTML, so a failure here leaves a complete, readable page.
import { countAt, formatCount } from './lib/counter.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.documentElement.classList.add('js');

if (!reduced) {
  // Reveal on entry, staggered by position within the section.
  const revealables = [...document.querySelectorAll('.reveal')];
  if (revealables.length && 'IntersectionObserver' in window) {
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
  const match = raw.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return;
  const [, prefix, digits, suffix] = match;
  const target = Number(digits.replace(/,/g, ''));
  if (!Number.isFinite(target) || target <= 0) return;
  const decimals = (digits.split('.')[1] || '').length;
  const started = performance.now();
  const DURATION = 900;

  const step = (now) => {
    const t = Math.min(1, (now - started) / DURATION);
    const eased = 1 - Math.pow(1 - t, 3);
    const value = countAt(eased, 0, target);
    el.textContent = prefix + (decimals
      ? (value / 10 ** decimals * 1).toFixed(decimals)
      : formatCount(value)) + suffix;
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = raw;
  };
  requestAnimationFrame(step);
}
