// Builds the client-videos section. Run via tools/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { videos, PLACEHOLDERS } from './videos.mjs';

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

const real = (v, i) => [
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

const tiles = videos.length
  ? videos.map(real).join(NL)
  : Array.from({ length: PLACEHOLDERS }, (_, i) => placeholder(i)).join(NL);

const note = videos.length
  ? 'Clients talking about the work in their own words.'
  : 'Clients talking about the work in their own words. These are being filmed — each slot fills in as a client approves theirs for publishing.';

const section = [
  '<!-- VIDEOS:START -->',
  // The band wrapper carries the gradient: .act is a centred 1180px column, so
  // a background on it would stop at the text edges instead of bleeding.
  '  <div class="band band--videos">',
  '  <section id="act-videos-wall" class="act act--videos-wall">',
  '    <p class="kicker reveal">In their words</p>',
  '    <h2 class="h2 reveal">Client videos.</h2>',
  '    <p class="note reveal">' + note + '</p>',
  '    <ul class="vgrid">',
  tiles,
  '    </ul>',
  '  </section>',
  '  </div>',
  '  <!-- VIDEOS:END -->',
].join(NL);

const idx = readFileSync('index.html', 'utf8');
const marker = /<!-- VIDEOS:START -->[\s\S]*?<!-- VIDEOS:END -->/;
if (!marker.test(idx)) throw new Error('VIDEOS markers not found in index.html');
writeFileSync('index.html', idx.replace(marker, section), 'utf8');
console.log(videos.length
  ? 'videos section built with ' + videos.length + ' client video(s)'
  : 'videos section built with ' + PLACEHOLDERS + ' placeholder(s) — no client videos supplied yet');
