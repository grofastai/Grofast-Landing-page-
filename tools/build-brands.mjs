// Generates brands/<slug>.html from tools/brands.mjs and rewrites the brand grid
// in index.html. Run: node tools/build-brands.mjs
import { readFileSync, writeFileSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { brands as allBrands } from './brands.mjs';

const SITE = 'https://grofasttestimonials.vercel.app';

// Case-study pages and the carousel cover the personal-branding clients only —
// the ones you sent with an Instagram ID. Ads and promotion clients are real
// clients and appear in the logo strip and hero, but they have no story to tell
// on a page of their own.
const brands = allBrands.filter((b) => b.personalBranding);
import { tear } from './tear.mjs';

const NL = '\n';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const sampleBand = NL + '      <p class="sample-band">Results not published yet</p>';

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
  const description = b.sample
    ? 'Grofast Digital brand profile: ' + b.name + ' — ' + b.industry + '. Results are being prepared.'
    : 'How Grofast Digital helped ' + b.name + ' grow its profile.';
  const canonical = SITE + '/brands/' + b.slug + '.html';
  const figures = b.figures.map(([k, v]) => {
    // The real value ships in the HTML; JS only counts up to it, so a JS
    // failure still reads correctly.
    const attr = /[0-9]/.test(v) ? ' data-countup="' + esc(v) + '"' : '';
    return '        <div class="bigfigure reveal"><dt>' + esc(k) + '</dt><dd' + attr + '>' + esc(v) + '</dd></div>';
  }).join(NL);

  const link = b.profile
    ? '      <a class="profile-cta" href="' + esc(b.profile) + '" target="_blank" rel="noopener">Open their Instagram ↗</a>'
    : '      <p class="pending">Profile link pending — published once we hold the real URL.</p>';

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>' + esc(b.name) + ' — Grofast Digital</title>',
    '<meta name="description" content="' + esc(description) + '">',
    '<link rel="canonical" href="' + canonical + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="' + esc(b.name) + ' | Grofast Digital">',
    '<meta property="og:description" content="' + esc(description) + '">',
    '<meta property="og:url" content="' + canonical + '">',
    // The site-wide card. A per-client card would be better and is a small
    // change here, but it would mean fifteen more images to keep in step.
    '<meta property="og:image" content="' + SITE + '/assets/img/og.jpg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="Grofast — we make local businesses easier to notice.">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:image" content="' + SITE + '/assets/img/og.jpg">',
    '<link rel="stylesheet" href="../assets/css/app.css">',
    '</head>',
    '<body class="brandpage">',
    '<a class="skip-link" href="#main-content">Skip to content</a>',
    '<header class="site-header site-header--case">',
    '  <div class="site-header__inner">',
    '    <a class="site-brand" href="../index.html" aria-label="Grofast, group of companies">',
    '      <img class="site-brand__mark" src="../assets/img/brand/grofast-logo.png" alt="" width="44" height="44">',
    '      <span class="site-brand__words">',
    '        <span class="site-brand__name">Grofast</span>',
    '      </span>',
    '    </a>',
    '    <nav class="site-nav" aria-label="Main navigation">',
    '      <a href="../index.html#act-brands">Our work</a>',
    '      <a href="../index.html#act-method">How we work</a>',
    '      <a href="../index.html#act-ask">Contact</a>',
    '    </nav>',
    '  </div>',
    '</header>',
    '<div class="spine" aria-hidden="true"><span class="spine__fill"></span></div>',
    '<main id="main-content">',
    '  <section class="act brandhero">',
    '    <p class="eyebrow"><a class="back" href="../index.html">← All brands</a></p>' + (b.sample ? sampleBand : ''),
    '    <p class="brandhero__no">' + no + '</p>',
    '    <h1 class="brandhero__name">' + esc(b.name) + '</h1>',
    '    <p class="brandhero__meta">' + esc(b.industry) + '</p>',
    (b.logo
      ? '    <img class="brandhero__logo reveal" src="../' + esc(b.logo) + '" alt="" width="140" height="112">'
      : '    <p class="brandhero__logo brandhero__logo--mono reveal">' + esc(b.monogram) + '</p>'),
    '  </section>',
    '',
    '  <div class="band band--paper">',
    '    ' + tear('down'),
    '  <section class="act brandstory">',
    '    <p class="kicker reveal">About</p>',
    '    <p class="pullquote reveal">' + esc(b.about) + '</p>',
    (b.story
      ? '    <p class="kicker reveal" style="margin-top:34px">What we did</p>' + NL +
        '    <p class="pullquote reveal">' + esc(b.story) + '</p>'
      : '    <p class="story-pending reveal">Results story to follow.</p>'),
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
    '    <a class="cta" href="mailto:grofastdigital@gmail.com?subject=Growth%20plan%20enquiry">Email Grofast</a>',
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

// Remove pages for clients no longer on the roster — a static host serves
// whatever is in the directory, so a dropped client would otherwise stay live.
const wanted = new Set(brands.map((b) => b.slug + '.html'));
for (const file of readdirSync('brands')) {
  if (!wanted.has(file)) {
    unlinkSync('brands/' + file);
    console.log('removed stale page: ' + file);
  }
}

const cards = brands.map((b) => {
  const label = b.sample ? 'Brand profile' : esc(b.industry);
  return [
    '          <li class="bcard">',
    '            <a class="bcard__link" href="brands/' + b.slug + '.html">',
    '              <span class="bcard__label">' + label + '</span>',
    '              <span class="bcard__art">' + (b.logo
      ? '<img src="' + esc(b.logo) + '" alt="" loading="lazy" width="150" height="120">'
      : '<span class="monogram">' + esc(b.monogram) + '</span>') + '</span>',
    '              <span class="bcard__name">' + esc(b.name) + '</span>',
    '              <span class="bcard__desc">' + (b.sample ? 'Results profile being prepared.' : esc(b.industry) + ' — verified results.') + '</span>',
    '              <span class="bcard__cta">' + (b.sample ? 'View brand' : 'View results') + '</span>',
    '            </a>',
    '          </li>',
  ].join(NL);
}).join(NL);

const idx = readFileSync('index.html', 'utf8');
const grid = [
  '$1',
  '      <div class="carousel">',
  '        <button type="button" class="carousel__nav carousel__nav--prev" aria-label="Scroll to previous brands">',
  '          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  '        </button>',
  '        <ul class="carousel__track" id="brandtrack">',
  cards,
  '        </ul>',
  '        <button type="button" class="carousel__nav carousel__nav--next" aria-label="Scroll to more brands">',
  '          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  '        </button>',
  '      </div>',
  '      $2',
].join(NL);
writeFileSync('index.html',
  idx.replace(/(<!-- BRANDS:START -->)[\s\S]*?(<!-- BRANDS:END -->)/, grid), 'utf8');

console.log('generated ' + brands.length + ' brand pages; grid rewritten');
