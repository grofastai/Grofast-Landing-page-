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

/* The process curve, drawn by scroll position rather than on entry.
 *
 * The line has been painted flat until now because an earlier scroll-triggered
 * draw left the band empty in every automated capture — it hid the section's
 * centrepiece and then waited on an observer to bring it back. This version
 * cannot do that. The path is only ever hidden by script, and only after the
 * offset for the *current* scroll position has already been written, so the
 * first frame after the class lands is correct rather than blank. Without JS,
 * on a reduced-motion setting, or below the width where the curve is replaced
 * by a vertical rail, the class is never added and the line stays painted.
 *
 * Scrubbed, not triggered: the offset is a function of scroll position, so
 * scrolling back up un-draws the line and puts the steps out again. */
const ptrack = document.querySelector('.process__track');
const pcurve = ptrack?.querySelector('.process__curve path');
if (!reduced && ptrack && pcurve && typeof pcurve.getTotalLength === 'function') {
  const wide = window.matchMedia('(min-width: 1000px)');
  const steps = [...ptrack.querySelectorAll('.pstep')];
  const len = pcurve.getTotalLength();

  // Where each node sits along the line, as a fraction of its length. The steps
  // are placed by percentage of the track, not by path distance, so the nearest
  // sampled point on the path is what maps one to the other. Measured once:
  // both the path and the offsets are fixed in viewBox units.
  const VB_W = 1200, VB_H = 1360, SAMPLES = 400;
  const along = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const at = (len * i) / SAMPLES;
    const pt = pcurve.getPointAtLength(at);
    along.push([pt.x, pt.y, at]);
  }
  const marks = steps.map((el) => {
    const cs = getComputedStyle(el);
    const sx = (parseFloat(cs.getPropertyValue('--x')) / 100) * VB_W;
    const sy = (parseFloat(cs.getPropertyValue('--y')) / 100) * VB_H;
    let best = 0, bestD = Infinity;
    for (const [x, y, at] of along) {
      const d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
      if (d < bestD) { bestD = d; best = at; }
    }
    return best / len;
  });

  let queued = false;
  const draw = () => {
    queued = false;
    const r = ptrack.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    // Anchored to the track's own edges rather than to a fraction of its height:
    // the draw starts as its top enters low in the viewport and finishes as its
    // bottom nears the foot of the screen. Tying it to height alone finished the
    // line about 60% of the way down, leaving the last three nodes lit with the
    // whole back half of the section still to scroll.
    const startAt = vh * 0.85;
    const endTop = vh * 0.9 - r.height;
    const travel = Math.max(startAt - endTop, 1);
    const p = Math.min(1, Math.max(0, (startAt - r.top) / travel));
    pcurve.style.strokeDashoffset = String(len * (1 - p));
    steps.forEach((el, i) => el.classList.toggle('is-on', p >= marks[i]));
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  };

  const enable = () => {
    pcurve.style.strokeDasharray = String(len);
    draw();                                   // offset written before anything hides
    ptrack.classList.add('process--draw');
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  };
  const disable = () => {
    ptrack.classList.remove('process--draw');
    pcurve.style.strokeDasharray = '';
    pcurve.style.strokeDashoffset = '';
    steps.forEach((el) => el.classList.remove('is-on'));
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
  };

  const sync = () => (wide.matches ? enable() : disable());
  wide.addEventListener('change', sync);
  sync();
}

/* Client videos. Two rules: only one plays at a time, and on a small screen the
   one a person taps takes over the viewport until they come back out.
   The promoted element is the tile's own <video> — removing a media element
   from its place in the document pauses it and drops what it has buffered, so
   an overlay that moved the node would stutter on every open. Here only a
   class changes; playback never notices. */
const vwall = document.querySelector('#act-videos-wall');
if (vwall) {
  const vids = [...vwall.querySelectorAll('.vcard__video')];
  const small = matchMedia('(max-width: 900px)');

  const back = document.createElement('div');
  back.className = 'vlight-back';
  const shutBtn = document.createElement('button');
  shutBtn.className = 'vlight-close';
  shutBtn.type = 'button';
  shutBtn.setAttribute('aria-label', 'Close video');
  shutBtn.innerHTML = '&#10005;';
  document.body.append(back, shutBtn);

  let lit = null;
  /* Opening pushes a history entry so the phone's own back gesture closes the
     video instead of leaving the page. */
  let pushed = false;

  const open = (v) => {
    if (lit === v) return;
    lit = v;
    v.classList.add('is-lit');
    back.classList.add('is-on');
    shutBtn.classList.add('is-on');
    document.body.classList.add('vlight-open');
    if (!pushed) { history.pushState({ vlight: 1 }, ''); pushed = true; }
  };

  const shut = (fromPop) => {
    if (!lit) return;
    lit.classList.remove('is-lit');
    lit.pause();
    lit = null;
    back.classList.remove('is-on');
    shutBtn.classList.remove('is-on');
    document.body.classList.remove('vlight-open');
    if (pushed) { pushed = false; if (!fromPop) history.back(); }
  };

  vids.forEach((v) => {
    v.addEventListener('play', () => {
      vids.forEach((other) => { if (other !== v) other.pause(); });
      if (small.matches) open(v);
    });
    v.addEventListener('ended', () => shut(false));
  });

  back.addEventListener('click', () => shut(false));
  shutBtn.addEventListener('click', () => shut(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(false); });
  addEventListener('popstate', () => shut(true));
  /* Rotating to a wide layout mid-play would leave a stranded fixed video. */
  small.addEventListener('change', (e) => { if (!e.matches) shut(false); });
}
