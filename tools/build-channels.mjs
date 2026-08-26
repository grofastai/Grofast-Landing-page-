// Replaces the sentence listing Grofast's own channels with the plate of
// accounts. Run via tools/build.mjs.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { channels } from './channels.mjs';

const NL = String.fromCharCode(10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const missing = channels.filter((c) => c.image && !existsSync('assets/img/channels/' + c.image));
if (missing.length) {
  throw new Error('channels.mjs points at images that do not exist: '
    + missing.map((c) => c.image).join(', '));
}

const row = (c) => {
  const art = c.image
    ? '<img src="assets/img/channels/' + esc(c.image) + '" alt="" loading="lazy" width="88" height="88">'
    // A channel we have no picture for still shows, as its own initial.
    : '<span class="chan__letter" aria-hidden="true">' + esc(c.handle[0].toUpperCase()) + '</span>';
  return [
    '        <li class="chan">',
    '          <a class="chan__link" href="https://www.instagram.com/' + esc(c.handle) + '" target="_blank" rel="noopener noreferrer">',
    '            <span class="chan__art">' + art + '</span>',
    // The @ is drawn by CSS rather than written here, so it cannot drift away
    // from the handle on the flex row's gap.
    '            <span class="chan__handle">' + esc(c.handle) + '</span>',
    // The rule is what makes five links read as an index rather than a stack
    // of buttons. It carries no meaning, so it is hidden from the reader.
    '            <span class="chan__rule" aria-hidden="true"></span>',
    '            <span class="chan__go" aria-hidden="true">&#8599;</span>',
    '          </a>',
    '        </li>',
  ].join(NL);
};

const block = [
  '<!-- CHANNELS:START -->',
  '    <div class="channels">',
  '      <div class="channels__say">',
  '        <p class="channels__lead">Our own channels carry the <strong>400K+</strong> audience behind the influencer work.</p>',
  '        <p class="channels__claim">We are not renting someone else&rsquo;s reach.</p>',
  '      </div>',
  '      <ul class="chanlist">',
  channels.map(row).join(NL),
  '      </ul>',
  '    </div>',
  '    <!-- CHANNELS:END -->',
].join(NL);

const html = readFileSync('index.html', 'utf8');
const marker = /<!-- CHANNELS:START -->[\s\S]*?<!-- CHANNELS:END -->/;
if (!marker.test(html)) throw new Error('CHANNELS markers not found in index.html');
writeFileSync('index.html', html.replace(marker, block), 'utf8');
console.log('channel plate built with ' + channels.length + ' channels');
