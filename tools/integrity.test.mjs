import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { brands } from './brands.mjs';
import { videos } from './videos.mjs';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP_DIRS = new Set(['.git', 'node_modules', 'docs', 'tools', '.superpowers']);

/** Every .html file that a static deploy would serve from the repo root. */
function findServedHtmlFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue;
      out.push(...findServedHtmlFiles(full));
    } else if (entry.toLowerCase().endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const servedHtmlFiles = findServedHtmlFiles(ROOT);
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('at least index.html is among the served files', () => {
  assert.ok(servedHtmlFiles.some((f) => relative(ROOT, f) === 'index.html'),
    'index.html was not found by the served-file walk');
});

test('no unrendered template syntax ships in any served HTML', () => {
  for (const file of servedHtmlFiles) {
    const content = readFileSync(file, 'utf8');
    assert.equal(/\{\{|\}\}/.test(content), false,
      `found {{ }} in ${relative(ROOT, file)} — the page must not depend on a template runtime`);
  }
});










/* ---------- structure: index lists brands, each brand has a page ---------- */

const indexHtml = readFileSync(join(ROOT, 'index.html'), 'utf8');
const brandFiles = servedHtmlFiles.filter((f) => relative(ROOT, f).startsWith('brands'));

test('the approved hero still opens the index', () => {
  assert.ok(indexHtml.includes('gf-hero-frame'), 'hero frame missing');
  assert.ok(indexHtml.includes('gf-band'), 'hero logo band missing');
  assert.ok(indexHtml.indexOf('gf-hero-frame') < indexHtml.indexOf('id="act-brands"'),
    'the hero must come before the brand grid');
});




test('the home page runs hero, logos, brands, videos, method, channels, ask', () => {
  // The order was specified directly. Sections have been moved and removed on
  // this page repeatedly, and each move risks silently reshuffling the rest.
  // The services section was removed at the client's request; the channels row
  // that had been sitting inside it now stands on its own, still after the
  // proof, because "our own 400K+ audience" only lands once the work has.
  const order = ['MARQUEE:START', 'id="act-brands"', 'id="act-videos-wall"',
    'id="act-method"', 'id="act-channels"', 'id="act-ask"'];
  let last = indexHtml.indexOf('gf-hero-sec');
  assert.ok(last > 0, 'the hero is missing');
  for (const marker of order) {
    const at = indexHtml.indexOf(marker);
    assert.ok(at > 0, `home page is missing ${marker}`);
    assert.ok(at > last, `${marker} is out of order on the home page`);
    last = at;
  }
});


test('every page whose content is not real says so', () => {
  for (const file of brandFiles) {
    const page = readFileSync(file, 'utf8');
    const isFlagship = relative(ROOT, file).includes('manohar');
    if (isFlagship) continue;
    assert.ok(page.includes('Results not published yet'),
      `${relative(ROOT, file)} carries placeholder content without the sample band`);
  }
});


/* ---------- contact routes ---------- */

test('every contact route from the brochure is reachable from the page', () => {
  // The page shipped for weeks with a mailto as its only route. For a business
  // whose customers are local shop owners, a missing phone number is the whole
  // funnel: they will not open an email client to ask a question.
  const routes = [
    ['WhatsApp', 'https://wa.me/919159124541'],
    ['first phone', 'tel:+919159124541'],
    ['second phone', 'tel:+916382905922'],
    ['email', 'mailto:grofastdigital@gmail.com'],
  ];
  for (const [what, href] of routes) {
    assert.ok(indexHtml.includes(href), `the ${what} route is missing: ${href}`);
  }
  assert.match(indexHtml, /Kaveripattinam/, 'the office location is missing');
});

test('phone links are dialable, not decorative', () => {
  // A number typed as text is not tappable on a phone, and a tel: href with
  // spaces or brackets in it is not reliably dialable either.
  const tels = [...indexHtml.matchAll(/href="tel:([^"]+)"/g)].map((m) => m[1]);
  assert.ok(tels.length >= 2, `expected both numbers as tel: links, found ${tels.length}`);
  for (const t of tels) {
    assert.match(t, /^\+[0-9]+$/, `tel:${t} is not a bare international number`);
  }
});

test('no page quotes a price', () => {
  // Deliberate: packages are quoted per client and priced on the main site. A
  // rate card copied here would go stale the first time one changed.
  //
  // This used to guard the services list alone. That section is gone, and the
  // rule outlived it — so it now covers every served page, minus the one
  // figure that is a published client result rather than a price we charge.
  for (const file of servedHtmlFiles) {
    const text = readFileSync(file, 'utf8')
      .replace(/&#8377;5 lakh|₹5 lakh|₹5L\+?/g, '')   // Manohar's revenue, a result
      .replace(/<!--[\s\S]*?-->/g, '');
    assert.doesNotMatch(text, /₹|&#8377;|Rs\.?\s*\d/,
      `${relative(ROOT, file)} quotes a price`);
  }
});

/* ---------- profile links ---------- */

test('every profile link points at an actual profile, never the bare homepage', () => {
  // The earlier rule was "no instagram links at all", because we held none.
  // Now that real URLs exist the risk inverts: a link that goes to
  // instagram.com's front page would still be a false promise of verification.
  for (const file of servedHtmlFiles) {
    const page = readFileSync(file, 'utf8');
    for (const [, href] of page.matchAll(/href="(https?:\/\/[^"]*instagram\.com[^"]*)"/g)) {
      const path = href.replace(/^https?:\/\/(www\.)?instagram\.com/, '');
      assert.ok(/^\/[A-Za-z0-9._]+\/?$/.test(path),
        `${relative(ROOT, file)}: "${href}" is not a profile URL`);
    }
  }
});

test('links carry no tracking parameters', () => {
  for (const b of brands) {
    if (!b.profile) continue;
    assert.ok(!b.profile.includes('igsh='), `${b.name} still carries an igsh tracking param`);
  }
});

test('every card links to the client it names, and only to a real profile', () => {
  // The carousel used to open a page on this site. There are no such pages now,
  // so a card goes to the client's own Instagram — which is also the only way a
  // visitor can still check a claim. A card must never link somewhere generic.
  const studies = brands.filter((b) => b.personalBranding);
  const carousel = indexHtml.match(/<!-- BRANDS:START -->[\s\S]*?<!-- BRANDS:END -->/);
  assert.ok(carousel, 'brand carousel markers are missing');

  assert.doesNotMatch(carousel[0], /href="brands\//,
    'a card still points at a per-client page, and those are gone');

  const hrefs = [...carousel[0].matchAll(/class="bcard__link" href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(hrefs.length, studies.length,
    `expected ${studies.length} profile links, found ${hrefs.length}`);
  for (const href of hrefs) {
    assert.ok(studies.some((b) => b.profile === href),
      `card links to ${href}, which is not a client profile in the roster`);
    assert.match(href, /^https:\/\/www\.instagram\.com\/[^/]+/,
      `${href} is not a profile path`);
  }
});

test('newest client is listed first', () => {
  // The supplied list ran oldest-first and is reversed here. Clients added from
  // logo files alone have no known date, so they sit after the dated ones.
  assert.equal(brands[0].slug, 'crave-house', 'the newest client must lead');
  const dated = brands.filter((b) => b.profile).map((b) => b.slug);
  assert.equal(dated[dated.length - 1], 'akashkrish-toyota',
    'the oldest client with a known link must close the dated run');
});

test('no client is captioned as a bare manufacturer name', () => {
  // "Akashkrish KTM" is the dealership's real name and fine. A client called
  // simply "KTM" would claim to be the manufacturer.
  for (const b of brands) {
    for (const marque of ['KTM', 'Mahindra', 'BGauss', 'Toyota', 'Renault', 'Bajaj', 'TVS']) {
      assert.notEqual(b.name.trim().toLowerCase(), marque.toLowerCase(),
        `${b.slug} is captioned as the bare manufacturer "${marque}"`);
    }
  }
});

test('a client with no logo file falls back to a monogram, never another brand mark', () => {
  const logos = brands.filter((b) => b.logo).map((b) => b.logo);
  assert.equal(new Set(logos).size, logos.length, 'a logo file is reused across two clients');
  for (const b of brands.filter((x) => !x.logo)) {
    assert.ok(b.monogram && b.monogram.length >= 1, `${b.slug} has no monogram fallback`);
  }
});

test('no brand page exists for a client without a published case study', () => {
  const wanted = new Set(brands.filter((b) => b.personalBranding).map((b) => b.slug + '.html'));
  for (const file of brandFiles) {
    const name = relative(ROOT, file).split(sep).pop();
    assert.ok(wanted.has(name), `stale page still served: brands/${name}`);
  }
});

test('the marquee duplicates its set exactly, so the loop has no gap', () => {
  // The animation translates by -50%; that only lands seamlessly if the two
  // sets hold identical content.
  const sets = [...indexHtml.matchAll(/<ul class="marquee__set"[^>]*>([\s\S]*?)<\/ul>/g)]
    .map((m) => m[1].trim());
  assert.equal(sets.length, 2, 'expected exactly two marquee sets');
  assert.equal(sets[0], sets[1], 'the two marquee sets differ, so the loop will jump');
});

test('the duplicated marquee set is hidden from assistive tech', () => {
  const second = indexHtml.split('<ul class="marquee__set"')[2] || '';
  assert.ok(second.startsWith(' aria-hidden="true"'),
    'the second copy must be aria-hidden so logos are not announced twice');
});

test('every client logo resolves to a file that exists', () => {
  for (const b of brands) {
    if (!b.logo) continue;
    assert.ok(existsSync(join(ROOT, b.logo)), `${b.slug} points at a missing logo: ${b.logo}`);
  }
});

test('the hero band and the roster draw from the same logo folder', () => {
  const heroSrcs = [...indexHtml.matchAll(/id="hero-\d+" src="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(heroSrcs.length > 0, 'hero band has no logos');
  for (const src of heroSrcs) {
    assert.ok(src.startsWith('assets/img/main/'),
      `hero logo ${src} is not from the managed folder, so updating it would not reflect`);
    assert.ok(existsSync(join(ROOT, src)), `hero logo missing on disk: ${src}`);
  }
});

test('every image on every page resolves to a file that exists', () => {
  // 28 images shipped broken because a generator prepended a path prefix to a
  // value that already contained it. Nothing was checking, so nothing failed.
  for (const file of servedHtmlFiles) {
    const dir = relative(ROOT, file).includes(sep) ? join(ROOT, 'brands') : ROOT;
    const html = readFileSync(file, 'utf8');
    for (const [, src] of html.matchAll(/<img[^>]+src="([^"]+)"/g)) {
      if (/^(https?:)?\/\//.test(src) || src.startsWith('data:')) continue;
      const resolved = src.startsWith('../') ? join(ROOT, src.slice(3)) : join(dir, src);
      assert.ok(existsSync(resolved),
        `${relative(ROOT, file)} references a missing image: ${src}`);
    }
  }
});

test('every hero column opens with a ghost card', () => {
  // The column margin subtracts a ghost's height, so a missing ghost lifts the
  // column and flattens the stagger. This regressed once when the hero became
  // generated and the ghost was left out of the template.
  const cols = [...indexHtml.matchAll(/<div class="gf-col"[^>]*>([\s\S]*?)<\/div>\s*(?=<div class="gf-col"|<!-- HEROBAND:END)/g)];
  assert.ok(cols.length >= 8, `expected the hero columns, found ${cols.length}`);
  for (const [i, c] of cols.entries()) {
    assert.ok(c[1].includes('gf-ghost'), `hero column ${i + 1} has no ghost card`);
  }
});

test('every @font-face resolves and no font file is unreferenced', () => {
  // Both halves matter. A missing file silently falls back to system-ui, which
  // looks nearly right on the machine that has Poppins installed; an orphan is
  // dead weight shipped on every visit. Two weight steps were dropped when the
  // headings lightened, and only a check like this catches the other half.
  const css = readFileSync(join(ROOT, 'assets', 'css', 'app.css'), 'utf8');
  const referenced = new Set([...css.matchAll(/url\("(assets\/fonts\/[^"]+)"\)/g)].map((m) => m[1]));
  assert.ok(referenced.size > 0, 'no @font-face rules found');
  for (const ref of referenced) {
    assert.ok(existsSync(join(ROOT, ref)), `app.css references a missing font: ${ref}`);
  }
  for (const f of readdirSync(join(ROOT, 'assets', 'fonts'))) {
    assert.ok(referenced.has('assets/fonts/' + f), `unreferenced font file: ${f}`);
  }
});

test('the client strip stays out of the light band', () => {
  // The strip runs on black. It was briefly moved inside the light band to
  // rescue the dark logos; the logos are now fixed in the image pipeline
  // instead, so the strip belongs back on the dark page above the light band.
  const band = indexHtml.indexOf('<div class="band band--light">');
  const strip = indexHtml.indexOf('<!-- MARQUEE:START -->');
  assert.ok(band > 0 && strip > 0, 'band or strip markers missing');
  assert.ok(strip < band, 'the client strip must sit above the light band');
});

test('the marquee loop is seamless and never pauses', () => {
  // translateX(-50%) only lands cleanly if each set is exactly its logos plus
  // one trailing gap. A symmetric left+right padding makes the seam twice as
  // wide as every other gap, and a hover pause reads as a broken loop.
  const css = readFileSync(join(ROOT, 'assets', 'css', 'app.css'), 'utf8');
  const set = css.match(/\.marquee__set \{[\s\S]*?\}/)[0];
  assert.match(set, /padding: 0 var\(--gap\) 0 0/,
    'the trailing gap must be on the right only, and equal to the inner gap');
  assert.match(set, /gap: var\(--gap\)/);
  assert.doesNotMatch(css, /\.marquee:hover \.marquee__row/,
    'the strip must not pause on hover');
});

test('marquee logos are letterboxed, not cropped', () => {
  // max-width/max-height let a tall logo overflow its box, and the strip's
  // overflow: hidden then slices the bottom off every one of them.
  const css = readFileSync(join(ROOT, 'assets', 'css', 'app.css'), 'utf8');
  const img = css.match(/\.marquee__item img \{[\s\S]*?\}/)[0];
  assert.match(img, /object-fit: contain/);
});

test('every in-page anchor points at an element that exists', () => {
  // Both hero buttons were dead. They linked to #proof and #start, ids that
  // were never in the markup — the page's sections are act-brands and act-ask.
  // The primary calls to action did nothing at all, on every visit.
  for (const file of servedHtmlFiles) {
    const html = readFileSync(file, 'utf8');
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(ids.has(target),
        `${relative(ROOT, file)} links to #${target}, which is not an id on that page`);
    }
  }
});


test('every cross-page anchor points at an element that exists', () => {
  // The brand pages link back into the home page's sections — 45 links across
  // the fifteen of them. The same-page check cannot see these, and two dead
  // buttons have already shipped on this site once.
  const targets = new Map();
  for (const file of servedHtmlFiles) {
    targets.set(relative(ROOT, file).split(sep).join('/'),
      new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  for (const file of servedHtmlFiles) {
    const from = relative(ROOT, file).split(sep).join('/');
    const dir = from.includes('/') ? from.slice(0, from.lastIndexOf('/')) : '';
    const html = readFileSync(file, 'utf8');
    for (const [, href, id] of html.matchAll(/href="([^"#]+\.html)#([^"]+)"/g)) {
      const resolved = href.startsWith('../')
        ? href.slice(3)
        : (dir ? dir + '/' + href : href);
      const ids = targets.get(resolved);
      assert.ok(ids, `${from} links to ${href}, which is not a page in this site`);
      assert.ok(ids.has(id), `${from} links to ${href}#${id}, but that page has no such id`);
    }
  }
});

test('video placeholders never pose as testimonials', () => {
  // A placeholder is a slot. It carries its number and the fact that it is
  // waiting — never a client name, a quote, or a link that goes nowhere.
  const section = indexHtml.match(/<!-- VIDEOS:START -->[\s\S]*?<!-- VIDEOS:END -->/);
  assert.ok(section, 'the videos section is missing');
  const empties = [...section[0].matchAll(/<li class="vcard vcard--empty">[\s\S]*?<\/li>/g)];
  for (const [tile] of empties) {
    assert.doesNotMatch(tile, /<a\b/, 'an empty video tile must not be a link');
    // Text only: attribute delimiters are quotes too, and matching those made
    // this check fail on markup rather than on content.
    const text = tile.replace(/<[^>]*>/g, ' ');
    assert.doesNotMatch(text, /["“”']/, 'an empty video tile must not carry a quote');
    assert.match(tile, /Awaiting client video/, 'an empty video tile must say it is waiting');
  }
  const named = brands.map((b) => b.name).filter((n) => section[0].includes(n));
  if (empties.length) {
    assert.equal(named.length, 0,
      `placeholders must not name a client: ${named.join(', ')}`);
  }
});

test('the process nodes sit exactly on the curve', () => {
  // The line is an SVG path and the steps are HTML positioned over it as
  // percentages. Nothing links them but arithmetic, so an edit to one is
  // silently wrong until someone looks at the page. This checks the maths.
  const svg = indexHtml.match(/<svg class="process__curve" viewBox="0 0 (\d+) (\d+)"[\s\S]*?d="([^"]+)"/);
  assert.ok(svg, 'the process curve is missing');
  const [, vbW, vbH, d] = svg;

  // Every cubic segment's endpoint is a node the copy hangs from, except the
  // last, which runs the line off the right edge. A cubic carries three pairs
  // and the endpoint is the third, so take the last two numbers of each C.
  const ends = [...d.matchAll(/C([^C]+)/g)].map((m) => {
    const n = m[1].match(/-?[\d.]+/g).map(Number);
    return [n[n.length - 2], n[n.length - 1]];
  });
  assert.ok(ends.length >= 2, `expected curve segments, parsed ${ends.length}`);

  const steps = [...indexHtml.matchAll(/<li class="pstep" style="--x:([\d.]+)%;--y:([\d.]+)%"/g)]
    .map((m) => [Number(m[1]) / 100 * Number(vbW), Number(m[2]) / 100 * Number(vbH)]);
  assert.equal(steps.length, ends.length - 1,
    `${steps.length} steps but ${ends.length - 1} curve nodes before the run-off`);

  steps.forEach(([x, y], i) => {
    const [cx, cy] = ends[i];
    assert.ok(Math.abs(x - cx) < 0.6 && Math.abs(y - cy) < 0.6,
      `step ${i + 1} sits at ${x.toFixed(1)},${y.toFixed(1)} but its curve node is at ${cx},${cy}`);
  });
});

test('the process curve never runs through step copy', () => {
  // The nodes are held on the curve by the test above, but nothing held the
  // curve away from the text hanging off them. Two drafts of this path ran the
  // line straight through three copy blocks, and it was only caught by looking
  // at a screenshot. The rule the final geometry follows is: leave a node
  // horizontally, and only descend in the empty channel between the columns.
  const svg = indexHtml.match(/<svg class="process__curve" viewBox="0 0 (\d+) (\d+)"[\s\S]*?d="([^"]+)"/);
  assert.ok(svg, 'the process curve is missing');
  const [, vbW, vbH, d] = svg;
  const W = Number(vbW), H = Number(vbH);

  const nums = (str) => str.match(/-?[\d.]+/g).map(Number);
  let cursor = nums(d.match(/M([^C]+)/)[1]);
  const points = [];
  for (const m of d.matchAll(/C([^C]+)/g)) {
    const [x1, y1, x2, y2, x3, y3] = nums(m[1]);
    for (let i = 0; i <= 200; i++) {
      const t = i / 200, u = 1 - t;
      points.push([
        u * u * u * cursor[0] + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
        u * u * u * cursor[1] + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
      ]);
    }
    cursor = [x3, y3];
  }

  // A step's copy hangs below its node, the width of the step. The depth is
  // read off the CSS rather than measured: the title clears the node by 42px
  // and title plus body run to roughly 175 units at the track's own scale.
  // Conservative on purpose — the point is to catch a node or a control point
  // being moved into the text, not to police it to the pixel.
  const COPY_W = 0.26 * W, COPY_TOP = 30, COPY_BOTTOM = 175;
  const steps = [...indexHtml.matchAll(/<li class="pstep" style="--x:([\d.]+)%;--y:([\d.]+)%"/g)]
    .map((m) => [Number(m[1]) / 100 * W, Number(m[2]) / 100 * H]);
  assert.equal(steps.length, 6, `expected 6 steps, parsed ${steps.length}`);

  steps.forEach(([nx, ny], i) => {
    const hit = points.find(([x, y]) =>
      x > nx && x < nx + COPY_W && y > ny + COPY_TOP && y < ny + COPY_BOTTOM);
    assert.ok(!hit, hit && `the curve passes through step ${i + 1}'s copy at `
      + `${hit[0].toFixed(0)},${hit[1].toFixed(0)} — the block runs `
      + `${nx.toFixed(0)},${(ny + COPY_TOP).toFixed(0)} to `
      + `${(nx + COPY_W).toFixed(0)},${(ny + COPY_BOTTOM).toFixed(0)}`);
  });
});

test('no committed image ships without being used', () => {
  // Eleven logos from the original bundle sat here long after the managed
  // image folders replaced them — 723KB, committed, and served on every
  // deploy, referenced by nothing. The generated folders are excluded: those
  // are rebuilt from IMAGES/ every time and cleaned up by sync-images.
  const dir = join(ROOT, 'assets', 'img');
  const used = [...servedHtmlFiles.map((f) => readFileSync(f, 'utf8')),
    readFileSync(join(ROOT, 'assets', 'css', 'app.css'), 'utf8'),
    readFileSync(join(ROOT, 'tools', 'brands.mjs'), 'utf8')].join('\n');
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    assert.ok(used.includes(entry.name),
      `assets/img/${entry.name} is referenced by nothing — delete it or use it`);
  }
});

test('every page offers a social preview image that exists', () => {
  // A link to this site used to share with no picture at all, which is a poor
  // look for an agency whose business is social media. The URL is absolute
  // because a relative one is not resolvable by the crawler that reads it.
  const expected = 'https://grofasttestimonials.vercel.app/assets/img/og.jpg';
  assert.ok(existsSync(join(ROOT, 'assets', 'img', 'og.jpg')),
    'assets/img/og.jpg is missing — run node tools/build-og.mjs');
  for (const file of servedHtmlFiles) {
    const html = readFileSync(file, 'utf8');
    const name = relative(ROOT, file);
    assert.match(html, /<meta property="og:image" content="([^"]+)"/,
      `${name} has no og:image`);
    assert.ok(html.includes('content="' + expected + '"'),
      `${name}'s og:image must be the absolute URL ${expected}`);
    assert.match(html, /name="twitter:card" content="summary_large_image"/,
      `${name} has no twitter:card, so X shows a thumbnail instead of the card`);
  }
});


test('every listed client video has its files on disk', () => {
  // The masters are not in the repo and the transcode is a separate opt-in
  // command, so adding an entry to videos.mjs without running `npm run videos`
  // ships a tile with a dead <source> and a missing poster — which looks like
  // a broken page rather than a missing video.
  for (const v of videos) {
    if (!v.slug) continue;                       // an externally hosted link
    for (const f of ['assets/video/' + v.slug + '.mp4',
                     'assets/img/video/' + v.slug + '.jpg']) {
      assert.ok(existsSync(join(ROOT, f)),
        `${v.client}: ${f} is missing — run npm run videos`);
    }
  }
});

test('no client video is left stranded alone on the last row', () => {
  // A grid on this page has already shipped with one item alone on its own
  // row. build-videos.mjs picks the column count to avoid it; this is the
  // check that the arithmetic still holds for whatever count exists now.
  const section = indexHtml.match(/<!-- VIDEOS:START -->[\s\S]*?<!-- VIDEOS:END -->/)[0];
  const tiles = [...section.matchAll(/<li class="vcard/g)].length;
  const cols = Number(section.match(/--vgrid-cols:\s*(\d+)/)?.[1]);
  assert.ok(cols >= 1, 'the videos grid does not declare a column count');
  const lastRow = tiles % cols;
  assert.notEqual(lastRow, 1,
    `${tiles} tiles in ${cols} columns leaves one alone on the last row`);
});

test('a hosted client video plays in place rather than linking to the file', () => {
  // An <a href="…/x.mp4"> navigates the visitor away to a bare video file with
  // no way back. Hosted tiles must be a real <video> element, and it must not
  // preload — five testimonials that each fetch megabytes on page load would
  // cost more than the section is worth.
  const section = indexHtml.match(/<!-- VIDEOS:START -->[\s\S]*?<!-- VIDEOS:END -->/)[0];
  assert.doesNotMatch(section, /<a[^>]+href="[^"]*\.mp4"/,
    'a video tile links straight at an .mp4');
  for (const [tag] of section.matchAll(/<video[\s\S]*?>/g)) {
    assert.match(tag, /controls/, 'a hosted video has no controls');
    assert.match(tag, /preload="none"/, 'a hosted video preloads on page load');
    assert.match(tag, /playsinline/, 'a hosted video will go fullscreen on iOS');
    assert.match(tag, /aria-label="/, 'a hosted video has no accessible name');
  }
});

test('every class the videos section emits is actually styled', () => {
  // This exists because the .vcard__video rule was lost in an edit and nothing
  // caught it. A <video> with no CSS width renders at its intrinsic size —
  // 720x1280 each — so the tiles filled the screen and the page grew a
  // horizontal scrollbar. The markup was fine; the stylesheet was not, and no
  // test looked at the two together.
  const css = readFileSync(join(ROOT, 'assets/css/app.css'), 'utf8');
  const section = indexHtml.match(/<!-- VIDEOS:START -->[\s\S]*?<!-- VIDEOS:END -->/)[0];

  const used = new Set();
  for (const [, list] of section.matchAll(/class="([^"]+)"/g)) {
    for (const c of list.trim().split(/\s+/)) used.add(c);
  }
  // `reveal` is behavioural — the scroll observer adds the visible state.
  used.delete('reveal');

  for (const c of used) {
    assert.ok(css.includes('.' + c),
      `.${c} is on an element in the videos section but has no rule in app.css`);
  }

  // The one that broke, named explicitly: a <video> must be given a width, or
  // the browser uses the file's own 720x1280.
  assert.match(css, /\.vcard__video\s*\{[^}]*width:/,
    '.vcard__video must set a width, or the videos render at full resolution');

  // The build writes --vgrid-cols on the element; the stylesheet has to read it.
  assert.match(section, /--vgrid-cols:\s*\d+/, 'the build did not write --vgrid-cols');
  assert.match(css, /grid-template-columns:\s*repeat\(var\(--vgrid-cols/,
    'app.css ignores --vgrid-cols, so the column count the build picked does nothing');
});
