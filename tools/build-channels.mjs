// Replaces the sentence listing Grofast's own channels with the facepile and
// the claim beside it. Run via tools/build.mjs.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { channels } from './channels.mjs';
import { youtubeCount } from './live.mjs';

const NL = String.fromCharCode(10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const missing = channels.filter((c) => c.image && !existsSync('assets/img/channels/' + c.image));
if (missing.length) {
  throw new Error('channels.mjs points at images that do not exist: '
    + missing.map((c) => c.image).join(', '));
}

// The headline counts the accounts, so the count comes from the roster. Adding
// a sixth channel should not leave the page saying "Five".
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five',
               'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const spell = (n) => WORDS[n] || String(n);

// The pictures overlap, so they cannot each be a separate stop for a keyboard
// or a screen reader without saying every account twice. They are the mouse
// target and the illustration; the handles below are the real links.
const face = (c) => {
  const art = c.image
    ? '<img src="assets/img/channels/' + esc(c.image) + '" alt="" loading="lazy" width="88" height="88">'
    // A channel we have no picture for still shows, as its own initial.
    : '<span class="chan__letter">' + esc(c.handle[0].toUpperCase()) + '</span>';
  return [
    '        <li class="chan">',
    '          <a class="chan__art" href="https://www.instagram.com/' + esc(c.handle) + '"'
      + ' target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">' + art + '</a>',
    '        </li>',
  ].join(NL);
};

const name = (c) => [
  '        <li class="chanames__i">',
  '          <a class="chanames__l" href="https://www.instagram.com/' + esc(c.handle) + '"'
    + ' target="_blank" rel="noopener noreferrer">' + esc(c.handle) + '</a>',
  '        </li>',
].join(NL);

// The same channels on YouTube, each with its subscriber count once the
// updater has read it. A channel with no reading yet is left out rather than
// shown with a blank or a guessed number.
const YT_LOGO = '<svg class="ytlogo" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#FF0000"/><path d="M11.5 6l6.5 4-6.5 4z" fill="#FFFFFF"/></svg>';

const onYoutube = channels
  .filter((c) => c.youtube && youtubeCount(c.youtube))
  .map((c) => [
    '          <li>',
    '            <a class="ytchip" href="https://www.youtube.com/' + esc(c.youtube) + '" target="_blank" rel="noopener noreferrer">',
    '              ' + YT_LOGO,
    '              <span class="ytchip__txt"><span class="ytchip__name">' + esc(c.youtube.replace(/^@/, '')) + '</span>'
      + '<span class="ytchip__n">' + esc(youtubeCount(c.youtube)) + ' subscribers</span></span>',
    '            </a>',
    '          </li>',
  ].join(NL));

const youtubeBlock = onYoutube.length ? [
  '        <ul class="ytchips" aria-label="Our YouTube channels">',
  ...onYoutube,
  '        </ul>',
] : [];

const block = [
  '<!-- CHANNELS:START -->',
  '    <div class="channels">',
  '      <ul class="chanpile">',
  channels.map(face).join(NL),
  '      </ul>',
  '      <div class="channels__say">',
  '        <p class="channels__big">' + spell(channels.length) + ' accounts. '
    + '<strong>400K+</strong> people. All ours.</p>',
  '        <ul class="chanames">',
  channels.map(name).join(NL),
  '        </ul>',
  ...youtubeBlock,
  '        <p class="channels__claim">We are not renting someone else&rsquo;s reach.</p>',
  '      </div>',
  '    </div>',
  '    <!-- CHANNELS:END -->',
].join(NL);

const html = readFileSync('index.html', 'utf8');
const marker = /<!-- CHANNELS:START -->[\s\S]*?<!-- CHANNELS:END -->/;
if (!marker.test(html)) throw new Error('CHANNELS markers not found in index.html');
writeFileSync('index.html', html.replace(marker, block), 'utf8');
console.log('channel facepile built with ' + channels.length + ' channels');
