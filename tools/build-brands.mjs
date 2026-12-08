// Rewrites the brand carousel in index.html from tools/brands.mjs.
// Run: node tools/build-brands.mjs
//
// This used to generate a page per client too. The site is a single landing
// page now, so the cards link out to each client's own Instagram instead.
import { readFileSync, writeFileSync } from 'node:fs';
import { brands as allBrands } from './brands.mjs';

// Case-study pages and the carousel cover the personal-branding clients only —
// the ones you sent with an Instagram ID. Ads and promotion clients are real
// clients and appear in the logo strip and hero, but they have no story to tell
// on a page of their own.
const brands = allBrands.filter((b) => b.personalBranding);
import { tear } from './tear.mjs';

const NL = '\n';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// YouTube's mark, drawn inline so it stays sharp at any size and costs no request.
const YT_LOGO = '<svg class="ytlogo" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#FF0000"/><path d="M11.5 6l6.5 4-6.5 4z" fill="#FFFFFF"/></svg>';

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

// One page, no sub-pages. A card that has a real Instagram profile links
// straight out to it — that is the client's own page, not navigation of this
// site, and it is the only way a visitor can still check a claim now that the
// case-study pages are gone. A client without one is a plain card.
const cards = brands.map((b) => {
  const art = b.logo
    ? '<img src="' + esc(b.logo) + '" alt="" loading="lazy" width="150" height="120">'
    : '<span class="monogram">' + esc(b.monogram) + '</span>';
  // Followers before and after, where the client has supplied both. Where they
  // have not, the card says so — an empty pair of figures on a results card is
  // exactly the place an invented number would go unnoticed.
  const { startFollowers: was, nowFollowers: now } = b.metrics;
  // A client running more than one account gets a row per account instead. The
  // counts are current and no starting figure exists for either, so there is no
  // growth to draw — listing them is the honest shape.
  const growth = (b.accounts && b.accounts.length)
    ? [
        '              <span class="accounts">',
        ...b.accounts.flatMap((a) => [
          '                <span class="accounts__row">',
          '                  <span class="accounts__at">@' + esc(a.handle) + '</span>',
          '                  <span class="accounts__n">' + esc(a.followers) + '</span>',
          '                </span>',
        ]),
        '              </span>',
      ]
    : was && now
    ? [
        '              <span class="growth">',
        '                <span class="growth__col"><span class="growth__k">Before</span><span class="growth__v">' + esc(was) + '</span></span>',
        '                <span class="growth__arrow" aria-hidden="true">→</span>',
        '                <span class="growth__col"><span class="growth__k">Now</span><span class="growth__v growth__v--now">' + esc(now) + '</span></span>',
        '              </span>',
      ]
    : ['              <span class="growth growth--none">Follower numbers not published yet</span>'];

  // YouTube, where the client has a channel and the updater has read it. It is
  // a row, not a link: the whole card is already the link to their Instagram,
  // and a link inside a link is invalid markup.
  if (b.youtube && b.youtubeSubscribers) {
    growth.push(
      '              <span class="ytbadge" title="YouTube ' + esc(b.youtube) + '">',
      '                ' + YT_LOGO,
      '                <span class="ytbadge__n">' + esc(b.youtubeSubscribers) + '</span>',
      '                <span class="ytbadge__k">YouTube<br>subscribers</span>',
      '              </span>',
    );
  }

  // Name, trade, link. The card used to carry a label row as well, but with the
  // description now showing the trade it said the same thing twice.
  const inner = [
    '              <span class="bcard__art">' + art + '</span>',
    '              <span class="bcard__name">' + esc(b.name) + '</span>',
    '              <span class="bcard__desc">' + esc(b.industry) + '</span>',
    ...growth,
  ];
  if (b.profile) {
    inner.push('              <span class="bcard__cta">Their Instagram <span aria-hidden="true">↗</span></span>');
    return [
      '          <li class="bcard">',
      '            <a class="bcard__link" href="' + esc(b.profile) + '" target="_blank" rel="noopener noreferrer">',
      ...inner,
      '            </a>',
      '          </li>',
    ].join(NL);
  }
  return [
    '          <li class="bcard">',
    '            <div class="bcard__link bcard__link--flat">',
    ...inner,
    '            </div>',
    '          </li>',
  ].join(NL);
}).join(NL);

// The FAQ quotes a client's growth in prose ("Manohar & Co ... went from 1,600
// to 92.5K followers"), once on the page and once in the structured data. The
// "now" figure is live, so both copies are rewritten from the roster here —
// otherwise every follower update would leave a stale, quotable claim behind.
// seo.test.mjs checks the result.
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const syncFaqFigures = (html) => allBrands.reduce((out, b) => {
  const { startFollowers: was, nowFollowers: now } = b.metrics;
  if (!was || !now) return out;
  const name = reEsc(b.name).replace(/&/g, '&(?:amp;)?');
  const re = new RegExp('(' + name + '[^."]*?from ' + reEsc(was) + ' to )[\\d.,]+[KMB]?( followers)', 'g');
  return out.replace(re, '$1' + now + '$2');
}, html);

const idx = syncFaqFigures(readFileSync('index.html', 'utf8'));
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

console.log('brand carousel rewritten with ' + brands.length + ' clients');
