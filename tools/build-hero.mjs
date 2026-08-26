// Rebuilds the hero logo wall from assets/img/main, so the hero always shows
// the current client set. Run via tools/build.mjs.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const NL = String.fromCharCode(10);

const files = readdirSync('assets/img/main')
  .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
  .sort();

// Rows drifting at different speeds behind the headline. Alternating the
// direction is what stops the wall reading as one sheet sliding past, and five
// rows is what it takes to cover a full-height hero rather than leaving a band
// through the middle with empty red above and below it.
const ROWS = [
  'gf-wall__row--l gf-wall__row--slow',
  'gf-wall__row--r',
  'gf-wall__row--l',
  'gf-wall__row--r gf-wall__row--slow',
  'gf-wall__row--l gf-wall__row--fast',
];

// Each row is duplicated: the loop translates the row by half its width, so
// the copy has to land exactly where the original began. Only the first copy
// carries the hero-NN ids — repeating them would put duplicate ids in the
// document, and the second copy is hidden from assistive tech anyway.
const cell = (f, n) =>
  '              <div class="gf-card"><img ' + (n === null ? '' : 'id="hero-' + String(n).padStart(2, '0') + '" ') +
  'src="assets/img/main/' + f + '" alt="" width="150" height="120"></div>';

// Each row carries a long window of the roster rather than a fifth of it: two
// copies of a four-logo row are narrower than a wide desktop, which would leave
// a visible gap in the loop. Nine covers past 3000px. The window starts at a
// different logo per row, so the rows never line up.
const PER_ROW = Math.min(9, files.length);

let n = 0;
const rows = ROWS.map((cls, ri) => {
  const from = Math.round((ri * files.length) / ROWS.length);
  const slice = Array.from({ length: PER_ROW }, (_, k) => files[(from + k) % files.length]);
  const ids = slice.map(() => ++n);
  const set = (withIds) => [
    '            <div class="gf-wall__set"' + (withIds ? '' : ' aria-hidden="true"') + '>',
    ...slice.map((f, i) => cell(f, withIds ? ids[i] : null)),
    '            </div>',
  ].join(NL);
  return [
    '          <div class="gf-wall__row ' + cls + '">',
    set(true),
    set(false),
    '          </div>',
  ].join(NL);
}).join(NL);

const html = readFileSync('index.html', 'utf8');
writeFileSync('index.html',
  html.replace(/(<!-- HEROBAND:START -->)[\s\S]*?(<!-- HEROBAND:END -->)/,
    '$1' + NL + rows + NL + '        $2'), 'utf8');

console.log('hero wall rebuilt from ' + files.length + ' logos');
