// Generates brands/<slug>.html from tools/brands.mjs and rewrites the brand grid
// in index.html. Run: node tools/build-brands.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { brands } from './brands.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const sampleBand = `
      <p class="sample-band">Sample — awaiting real content</p>`;

const counterBlock = `
      <section class="act act--videos" id="act-videos">
        <div class="stage">
          <div class="stage__readout">
            <p class="stage__count" id="counter">27,000</p>
            <p class="stage__label">followers</p>
            <canvas id="arc" class="stage__arc" width="640" height="180" aria-hidden="true"></canvas>
          </div>
          <ol class="beats">${Array.from({ length: 7 }, (_, i) =>
            `\n            <li class="beat" data-beat="${i + 1}"><span class="beat__no">Video 0${i + 1}</span></li>`).join('')}
          </ol>
        </div>
      </section>`;

function page(b) {
  const figures = b.figures.map(([k, v]) =>
    `        <div class="figure"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n');
  const link = b.profile
    ? `      <a class="cta" href="${esc(b.profile)}" target="_blank" rel="noopener">Open the profile</a>`
    : `      <p class="pending">Profile link pending — we publish it once we hold the real URL.</p>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(b.name)} — Grofast Digital</title>
<meta name="description" content="${esc(b.name)} — ${esc(b.industry)}. How the profile grew.">
<link rel="stylesheet" href="../assets/css/app.css">
</head>
<body>
<main>
  <section class="act act--brand">
    <p class="eyebrow"><a class="back" href="../index.html">← All brands</a></p>${b.sample ? sampleBand : ''}
    <img class="brand__logo" src="../assets/img/${esc(b.logo)}" alt="" width="120" height="96">
    <h1 class="h2">${esc(b.name)}</h1>
    <p class="caption">${esc(b.industry)}</p>
    <p class="note story">${esc(b.story)}</p>
  </section>
${b.counter ? counterBlock : ''}
  <section class="act act--arrival">
    <h2 class="h2">The numbers.</h2>
    <dl class="figures">
${figures}
    </dl>
${link}
  </section>

  <section class="act act--ask">
    <h2 class="h2">Want this for your business?</h2>
    <a class="cta" href="mailto:grofastdigital@gmail.com">Get your growth plan</a>
  </section>
</main>
${b.counter ? '<script type="module" src="../assets/js/app.js"></script>' : ''}
</body>
</html>
`;
}

for (const b of brands) writeFileSync(`brands/${b.slug}.html`, page(b), 'utf8');

// Rewrite the grid in index.html between the markers.
const cards = brands.map((b) => `        <li><a class="brandcard" href="brands/${b.slug}.html">
          <img class="brandcard__logo" src="assets/img/${esc(b.logo)}" alt="" loading="lazy" width="120" height="96">
          <span class="brandcard__name">${esc(b.name)}</span>
          <span class="brandcard__meta">${b.sample ? 'Story coming soon' : esc(b.industry)}</span>
        </a></li>`).join('\n');

const idx = readFileSync('index.html', 'utf8');
const out = idx.replace(
  /(<!-- BRANDS:START -->)[\s\S]*?(<!-- BRANDS:END -->)/,
  `$1\n      <ul class="brandgrid">\n${cards}\n      </ul>\n      $2`);
writeFileSync('index.html', out, 'utf8');
console.log(`generated ${brands.length} brand pages; grid rewritten`);
