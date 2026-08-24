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


// Follower figures saved from /edit. The numbers are already in the HTML from
// the roster; this only replaces a card when the store has something for it, so
// a failed fetch, an empty store or a removed function all leave the page as
// the build left it.
const cards = [...document.querySelectorAll('.bcard[data-slug]')];
if (cards.length && 'fetch' in window) {
  fetch('/api/numbers')
    .then((r) => (r.ok ? r.json() : null))
    .then((saved) => {
      if (!saved) return;
      for (const card of cards) {
        const v = saved[card.dataset.slug];
        if (!v || !v.before || !v.now) continue;
        const slot = card.querySelector('.growth');
        if (!slot) continue;
        slot.className = 'growth';
        slot.innerHTML =
          '<span class="growth__col"><span class="growth__k">Before</span>' +
          '<span class="growth__v"></span></span>' +
          '<span class="growth__arrow" aria-hidden="true">\u2192</span>' +
          '<span class="growth__col"><span class="growth__k">Now</span>' +
          '<span class="growth__v growth__v--now"></span></span>';
        // textContent, not innerHTML: these strings come from a store that a
        // person types into, and they land on the public page.
        slot.querySelectorAll('.growth__v')[0].textContent = v.before;
        slot.querySelectorAll('.growth__v')[1].textContent = v.now;
        if (v.asOf) {
          const when = document.createElement('span');
          when.className = 'growth__asof';
          when.textContent = 'as of ' + v.asOf;
          slot.insertAdjacentElement('afterend', when);
        }
      }
    })
    .catch(() => { /* the build-time figures stand */ });
}
