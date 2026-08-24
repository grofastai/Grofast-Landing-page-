// Builds the client-videos section. Run via tools/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { videos, PLACEHOLDERS } from './videos.mjs';
import { ORIGIN, abs } from './site.mjs';

// Durations are measured by `npm run videos` and committed, because this build
// also runs on Vercel where there is no ffprobe.
const meta = JSON.parse(readFileSync('tools/video-meta.json', 'utf8'));

const NL = String.fromCharCode(10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const pad = (n) => String(n).padStart(2, '0');

// A placeholder is a slot, not a testimonial. It carries no name and no words
// anyone did not say — only its number and the fact that it is waiting.
const placeholder = (i) => [
  '          <li class="vcard vcard--empty">',
  '            <div class="vcard__frame">',
  '              <span class="vcard__play" aria-hidden="true"></span>',
  '              <span class="vcard__slot">' + pad(i + 1) + '</span>',
  '            </div>',
  '            <p class="vcard__meta">Awaiting client video</p>',
  '          </li>',
].join(NL);

// A self-hosted video plays in place. Native <video controls> rather than a
// custom player: it is keyboard-operable and screen-reader-labelled for free,
// and it works with JavaScript off, which the rest of this page also does.
// preload="none" means five testimonials cost nothing until one is clicked —
// only the poster JPG loads, and that is 100KB.
const hosted = (v) => [
  '          <li class="vcard">',
  '            <video class="vcard__video" controls playsinline preload="none"',
  '                   poster="assets/img/video/' + esc(v.slug) + '.jpg"',
  '                   aria-label="' + esc(v.client) + ' on working with Grofast Digital">',
  '              <source src="assets/video/' + esc(v.slug) + '.mp4" type="video/mp4">',
  '            </video>',
  '            <p class="vcard__meta">' + esc(v.client) + '</p>',
  '          </li>',
].join(NL);

// Kept for anything that lives somewhere else — an Instagram reel or a
// YouTube link — which cannot be embedded without handing that platform the
// visitor's data on page load.
const linked = (v) => [
  '          <li class="vcard">',
  '            <a class="vcard__link" href="' + esc(v.href) + '" target="_blank" rel="noopener noreferrer">',
  '              <span class="vcard__frame">',
  v.poster ? '                <img src="' + esc(v.poster) + '" alt="" loading="lazy">' : '',
  '                <span class="vcard__play" aria-hidden="true"></span>',
  '              </span>',
  '              <span class="vcard__meta">' + esc(v.client) + '<span class="vcard__go" aria-hidden="true"> ↗</span></span>',
  '            </a>',
  '          </li>',
].filter(Boolean).join(NL);

const real = (v) => (v.slug ? hosted(v) : linked(v));

const tiles = videos.length
  ? videos.map(real).join(NL)
  : Array.from({ length: PLACEHOLDERS }, (_, i) => placeholder(i)).join(NL);

// The column count is decided here rather than fixed at 4 in the CSS, because
// four columns and five videos leaves the fifth stranded alone on its own row
// — the same defect a grid on this page has already shipped once. Prefer a
// count that divides the tiles exactly; failing that, any count that does not
// leave a single orphan. Below four tiles the count is held at 3 so one video
// does not stretch to the full width of a 1180px column.
const columns = (n) => {
  if (n <= 3) return 3;
  for (const c of [5, 4, 3]) if (n % c === 0) return c;
  for (const c of [5, 4, 3]) if (n % c !== 1) return c;
  return 4;
};
const cols = columns(videos.length || PLACEHOLDERS);

const note = videos.length
  ? 'Clients talking about the work in their own words.'
  : 'Clients talking about the work in their own words. These are being filmed — each slot fills in as a client approves theirs for publishing.';

// One VideoObject per hosted testimonial. Without this the videos are five
// opaque <video> tags to a crawler — the section reads as decoration, and the
// strongest proof on the page counts for nothing in search or in an answer.
//
// name/description/thumbnailUrl/uploadDate are what Google requires; contentUrl
// and duration are what make it eligible for a video result rather than just
// parsed. Nothing here describes what the client says: these are in Tamil and
// nobody has transcribed them, and inventing a summary of a real person's
// testimonial is not a thing to do for a rich result. Add `says` to an entry in
// videos.mjs when there is a real transcript and it will be used as the
// description instead.
const videoGraph = () => {
  const hostedOnes = videos.filter((v) => v.slug && meta[v.slug]);
  if (!hostedOnes.length) return [];
  const nodes = hostedOnes.map((v) => ({
    '@type': 'VideoObject',
    '@id': ORIGIN + '/#video-' + v.slug,
    name: v.client + ' on working with Grofast Digital',
    description: v.says
      || v.client + ' talking on camera about working with Grofast Digital, filmed at their own premises.',
    thumbnailUrl: abs('assets/img/video/' + v.slug + '.jpg'),
    contentUrl: abs('assets/video/' + v.slug + '.mp4'),
    uploadDate: v.published,
    duration: 'PT' + meta[v.slug].seconds + 'S',
    inLanguage: 'ta',
    isFamilyFriendly: true,
    publisher: { '@id': ORIGIN + '/#organization' },
    // The tile is not separately addressable, so the deep link is the section.
    url: ORIGIN + '/#act-videos-wall',
  }));
  return [
    '  <script type="application/ld+json">',
    JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }, null, 2),
    '  </scr' + 'ipt>',
  ];
};

const section = [
  '<!-- VIDEOS:START -->',
  // The band wrapper carries the gradient: .act is a centred 1180px column, so
  // a background on it would stop at the text edges instead of bleeding.
  '  <div class="band band--videos">',
  '  <section id="act-videos-wall" class="act act--videos-wall">',
  '    <p class="kicker reveal">In their words</p>',
  '    <h2 class="h2 reveal">Client videos.</h2>',
  '    <p class="note reveal">' + note + '</p>',
  '    <ul class="vgrid" style="--vgrid-cols: ' + cols + '">',
  tiles,
  '    </ul>',
  '  </section>',
  '  </div>',
  ...videoGraph(),
  '  <!-- VIDEOS:END -->',
].join(NL);

const idx = readFileSync('index.html', 'utf8');
const marker = /<!-- VIDEOS:START -->[\s\S]*?<!-- VIDEOS:END -->/;
if (!marker.test(idx)) throw new Error('VIDEOS markers not found in index.html');
writeFileSync('index.html', idx.replace(marker, section), 'utf8');
console.log(videos.length
  ? 'videos section built with ' + videos.length + ' client video(s)'
  : 'videos section built with ' + PLACEHOLDERS + ' placeholder(s) — no client videos supplied yet');
