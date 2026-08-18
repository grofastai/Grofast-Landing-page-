// Rebuilds the hero logo band from assets/img/main, so the hero always shows
// the current client set. Run via tools/build.mjs.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const NL = String.fromCharCode(10);

const files = readdirSync('assets/img/main')
  .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
  .sort();

// Fixed column shape; logos fill the slots in order and wrap if the folder
// holds fewer than the layout expects.
const COLUMNS = [[0, 1], [2], [3, 4], [5], [6, 7], [8], [9, 10], [11], [12, 13], [14]];
const OFFSETS = [148, 68, 156, 76, 150, 70, 154, 74, 68, 148];

// Every column opens with a ghost card, pulled above the hero's top edge and
// clipped by it. Not decoration: the column margin subtracts a ghost's height,
// so removing it lifts every column and flattens the stagger.
const GHOST = '            <div class="gf-card gf-ghost"></div>';

const cell = (f, i) =>
  '            <div class="gf-card"><img id="hero-' + String(i + 1).padStart(2, '0') +
  '" src="assets/img/main/' + f + '" alt="" loading="lazy" width="150" height="120"></div>';

let n = 0;
const cols = COLUMNS.map((slots, ci) => [
  '          <div class="gf-col" style="--t:' + OFFSETS[ci] + '">',
  GHOST,
  ...slots.map(() => cell(files[n % files.length], n++)),
  '          </div>',
].join(NL)).join(NL);

const html = readFileSync('index.html', 'utf8');
writeFileSync('index.html',
  html.replace(/(<!-- HEROBAND:START -->)[\s\S]*?(<!-- HEROBAND:END -->)/,
    '$1' + NL + cols + NL + '        $2'), 'utf8');

console.log('hero band rebuilt from ' + files.length + ' logos');
