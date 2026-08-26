// Site-wide motion: staggered reveals and the carousel arrows. Everything here
// is enhancement only — all content is already in the HTML, so a failure here
// leaves a complete, readable page.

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

/* The contact form has nowhere to post — the site is static — so it composes a
   WhatsApp message out of the answers and opens it. Delete this block when a
   real form replaces the one between FORM:START and FORM:END in index.html. */
const askform = document.querySelector('.askform');
if (askform) {
  askform.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (n) => askform.elements[n]?.value.trim() || '';
    const picked = (n) => askform.querySelector(`input[name="${n}"]:checked`)?.value || 'not said';
    const text = [
      `Hi Grofast — this is ${val('name') || 'someone'}.`,
      `Business: ${val('biz') || 'not said'}`,
      `Place: ${val('place') || 'not said'}`,
      `Done digital marketing before: ${picked('done')}`,
      `Immediate requirement: ${picked('now')}`,
    ].join('\n');
    window.open(`https://wa.me/919159124541?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  });
}
