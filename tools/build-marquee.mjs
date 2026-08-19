// Builds the auto-scrolling "all clients" strip between the hero and the
// carousel. Run: node tools/build-marquee.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const files = readdirSync('assets/img/all')
  .filter((f) => f.endsWith('.png'))
  .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

const logo = (f) =>
  '            <li class="marquee__item"><img src="assets/img/all/' + f +
  '" alt="" loading="lazy" decoding="async" width="130" height="104"></li>';

// The set is rendered twice: the animation translates by exactly -50%, so the
// second copy occupies the space the first vacates and the loop never shows a gap.
const strip = files.map(logo).join('\n');
const section = [
  '<!-- MARQUEE:START -->',
  '  <section class="marquee-sec" aria-label="Clients we have worked with">',
  '    <p class="marquee__label">' + files.length + ' brands featured here — ads, personal branding and promotion</p>',
  '    <div class="marquee">',
  '      <div class="marquee__row">',
  '        <ul class="marquee__set">',
  strip,
  '        </ul>',
  '        <ul class="marquee__set" aria-hidden="true">',
  strip,
  '        </ul>',
  '      </div>',
  '    </div>',
  '    <button class="marquee__pause" type="button" aria-pressed="false">Pause logo motion</button>',
  '  </section>',
  '  <!-- MARQUEE:END -->',
].join('\n');

const idx = readFileSync('index.html', 'utf8');
writeFileSync('index.html',
  idx.replace(/<!-- MARQUEE:START -->[\s\S]*?<!-- MARQUEE:END -->/, section), 'utf8');
console.log('marquee built with ' + files.length + ' logos');
