// Generates brands/<slug>.html from tools/brands.mjs and rewrites the brand grid
// in index.html. Run: node tools/build-brands.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { brands } from './brands.mjs';
import { tear } from './tear.mjs';

const NL = '\n';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const sampleBand = NL + '      <p class="sample-band">Sample — awaiting real content</p>';

const beats = Array.from({ length: 7 }, (_, i) =>
  '            <li class="beat" data-beat="' + (i + 1) + '"><span class="beat__no">Video 0' + (i + 1) + '</span></li>'
).join(NL);

const counterBlock = [
  '  <section class="act act--videos" id="act-videos">',
  '    <div class="stage">',
  '      <div class="stage__readout">',
  '        <p class="stage__count" id="counter">27,000</p>',
  '        <p class="stage__label">followers</p>',
  '        <canvas id="arc" class="stage__arc" width="640" height="180" aria-hidden="true"></canvas>',
  '      </div>',
  '      <ol class="beats">',
  beats,
  '      </ol>',
  '    </div>',
  '  </section>',
  '',
].join(NL);

function page(b, i) {
  const no = String(i + 1).padStart(2, '0');
  const figures = b.figures.map(([k, v]) => {
    // The real value ships in the HTML; JS only counts up to it, so a JS
    // failure still reads correctly.
    const attr = /[0-9]/.test(v) ? ' data-countup="' + esc(v) + '"' : '';
    return '        <div class="bigfigure reveal"><dt>' + esc(k) + '</dt><dd' + attr + '>' + esc(v) + '</dd></div>';
  }).join(NL);

  const link = b.profile
    ? '      <a class="cta" href="' + esc(b.profile) + '" target="_blank" rel="noopener">Open the profile ↗</a>'
    : '      <p class="pending">Profile link pending — published once we hold the real URL.</p>';

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>' + esc(b.name) + ' — Grofast Digital</title>',
    '<meta name="description" content="' + esc(b.name) + ' — ' + esc(b.industry) + '. How the profile grew.">',
    '<link rel="stylesheet" href="../assets/css/app.css">',
    '</head>',
    '<body class="brandpage">',
    '<div class="spine" aria-hidden="true"><span class="spine__fill"></span></div>',
    '<main>',
    '  <section class="act brandhero">',
    '    <p class="eyebrow"><a class="back" href="../index.html">← All brands</a></p>' + (b.sample ? sampleBand : ''),
    '    <p class="brandhero__no">' + no + '</p>',
    '    <h1 class="brandhero__name">' + esc(b.name) + '</h1>',
    '    <p class="brandhero__meta">' + esc(b.industry) + '</p>',
    '    <img class="brandhero__logo reveal" src="../assets/img/' + esc(b.logo) + '" alt="" width="140" height="112">',
    '  </section>',
    '',
    '  <div class="band band--paper">',
    '    ' + tear('down'),
    '  <section class="act brandstory">',
    '    <p class="kicker reveal">The story</p>',
    '    <p class="pullquote reveal">' + esc(b.story) + '</p>',
    '  </section>',
    '    ' + tear('up'),
    '  </div>',
    '',
    b.counter ? counterBlock : '',
    '  <section class="act act--arrival">',
    '    <p class="kicker reveal">The numbers</p>',
    '    <dl class="bigfigures">',
    figures,
    '    </dl>',
    link,
    '  </section>',
    '',
    '  <section class="act act--ask">',
    '    <h2 class="h2 reveal">Want this for your business?</h2>',
    '    <a class="cta" href="mailto:grofastdigital@gmail.com">Get your growth plan</a>',
    '  </section>',
    '</main>',
    '<script type="module" src="../assets/js/site.js"></script>',
    b.counter ? '<script type="module" src="../assets/js/app.js"></script>' : '',
    '</body>',
    '</html>',
    '',
  ].join(NL);
}

brands.forEach((b, i) => writeFileSync('brands/' + b.slug + '.html', page(b, i), 'utf8'));

const cards = brands.map((b, i) => {
  const no = String(i + 1).padStart(2, '0');
  const feature = b.sample ? '' : ' brandcard-wrap--feature';
  return [
    '        <li class="brandcard-wrap' + feature + '"><a class="brandcard reveal" href="brands/' + b.slug + '.html">',
    '          <span class="brandcard__no">' + no + '</span>',
    '          <span class="brandcard__art"><img src="assets/img/' + esc(b.logo) + '" alt="" loading="lazy" width="140" height="112"></span>',
    '          <span class="brandcard__name">' + esc(b.name) + '</span>',
    '          <span class="brandcard__meta">' + (b.sample ? 'Story coming soon' : esc(b.industry)) + '</span>',
    '          <span class="brandcard__go">View' + (b.sample ? '' : ' the story') + ' <em>→</em></span>',
    '        </a></li>',
  ].join(NL);
}).join(NL);

const idx = readFileSync('index.html', 'utf8');
const grid = '$1' + NL + '      <ul class="brandgrid">' + NL + cards + NL + '      </ul>' + NL + '      $2';
writeFileSync('index.html',
  idx.replace(/(<!-- BRANDS:START -->)[\s\S]*?(<!-- BRANDS:END -->)/, grid), 'utf8');

console.log('generated ' + brands.length + ' brand pages; grid rewritten');
