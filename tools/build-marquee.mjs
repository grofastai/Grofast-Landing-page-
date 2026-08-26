// Builds the auto-scrolling "all clients" strip between the hero and the
// carousel. Run: node tools/build-marquee.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// Same set of extensions sync-images accepts. This filter was .png only, so a
// logo replaced with a .jpeg was dropped from the strip without a word — the
// count just went down by one.
const files = readdirSync('assets/img/all')
  .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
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
  '    <p class="marquee__label">Brands we work with</p>',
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
  '  </section>',
  '  <!-- MARQUEE:END -->',
].join('\n');

const idx = readFileSync('index.html', 'utf8');
writeFileSync('index.html',
  idx.replace(/<!-- MARQUEE:START -->[\s\S]*?<!-- MARQUEE:END -->/, section), 'utf8');
console.log('marquee built with ' + files.length + ' logos');
