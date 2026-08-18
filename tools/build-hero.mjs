// Rebuilds the hero logo band from assets/img/main, so the hero shows the
// current client set. Run via tools/build.mjs.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const files = readdirSync('assets/img/main')
  .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
  .sort();

// The band is a fixed set of columns; logos fill them in order and wrap round
// if the folder holds fewer than the layout expects.
const COLUMNS = [
  [0, 1], [2], [3, 4], [5], [6, 7], [8], [9, 10], [11], [12, 13], [14],
];

const cell = (f, i) =>
  '            <div class="gf-card"><img id="hero-' + String(i + 1).padStart(2, '0') +
  '" src="assets/img/main/' + f + '" alt="" loading="lazy" width="150" height="120"></div>';

let n = 0;
const cols = COLUMNS.map((slots, ci) => {
  const inner = slots.map(() => cell(files[n % files.length], n++)).join('\n');
  return '          <div class="gf-col" style="--t:' + [148, 68, 156, 76, 150, 70, 154, 74, 68, 148][ci] + '">\n' +
         inner + '\n          </div>';
}).join('\n');

const html = readFileSync('index.html', 'utf8');
const out = html.replace(/(<!-- HEROBAND:START -->)[\s\S]*?(<!-- HEROBAND:END -->)/,
  '$1\n' + cols + '\n        $2');
writeFileSync('index.html', out, 'utf8');
console.log('hero band rebuilt from ' + files.length + ' logos');
