import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { brands } from './brands.mjs';
import { videos } from './videos.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ORIGIN = 'https://grofasttestimonials.vercel.app';
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

/** Every JSON-LD node on the page, from all blocks, flattened. */
function graph() {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/scr(?:ipt)>/g)];
  assert.ok(blocks.length, 'index.html carries no JSON-LD block');
  return blocks.flatMap(([, body], i) => {
    let parsed;
    try { parsed = JSON.parse(body); }
    catch (e) { assert.fail(`JSON-LD block ${i + 1} is not valid JSON: ${e.message}`); }
    assert.ok(Array.isArray(parsed['@graph']), `JSON-LD block ${i + 1} is not a @graph`);
    return parsed['@graph'];
  });
}
const node = (type) => graph().find((n) => n['@type'] === type);
const nodes = (type) => graph().filter((n) => n['@type'] === type);

/* ---------- head ---------- */

test('the structured data parses, and describes the business exactly once', () => {
  // There are two blocks on purpose: the entity graph is hand-written in the
  // head, and the VideoObjects are generated next to the tiles they describe.
  // Two blocks is fine. Two *businesses* is not — that is the drift this
  // guards, and counting blocks only ever guarded it by accident.
  const all = graph();
  assert.ok(all.length >= 3, 'the graph should hold the business, the site and the FAQ');
  assert.equal(nodes('ProfessionalService').length, 1,
    'the business must be described by exactly one node');

  const ids = all.map((n) => n['@id']).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, 'two JSON-LD nodes share an @id');

  // Every reference must resolve to a node that exists, or the graph is a set
  // of fragments rather than one description.
  const known = new Set(ids);
  const refs = JSON.stringify(all).match(/"@id":"[^"]+"/g) || [];
  for (const ref of new Set(refs)) {
    const id = ref.slice(7, -1);
    assert.ok(known.has(id), `${id} is referenced but no node defines it`);
  }
});

test('the title and description lead with the service and the place', () => {
  // "Social media growth for local businesses" described the offer and named
  // nowhere. Nobody searches that; they search a service and a town.
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  assert.match(title, /Krishnagiri/, 'the title must name the home district');
  assert.ok(title.length <= 75, `the title is ${title.length} chars and will be truncated`);

  const desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(desc.length >= 110 && desc.length <= 200,
    `the description is ${desc.length} chars — aim for 110-200`);
  assert.match(desc, /Krishnagiri|Hosur/, 'the description must name a place');
});

test('the geo meta and the structured data agree on where the office is', () => {
  // Two different coordinate pairs on one page is read as two businesses, and
  // the local pack is the thing this page most needs to appear in.
  const pos = html.match(/<meta name="geo\.position" content="([\d.]+);([\d.]+)"/);
  assert.ok(pos, 'geo.position is missing');
  const icbm = html.match(/<meta name="ICBM" content="([\d.]+), ?([\d.]+)"/);
  assert.ok(icbm, 'ICBM is missing');
  assert.deepEqual([icbm[1], icbm[2]], [pos[1], pos[2]], 'ICBM and geo.position disagree');

  const geo = node('ProfessionalService').geo;
  assert.equal(String(geo.latitude), pos[1], 'the JSON-LD latitude differs from geo.position');
  assert.equal(String(geo.longitude), pos[2], 'the JSON-LD longitude differs from geo.position');
});

/* ---------- entity consistency ---------- */

test('the business node carries the same contact details as the page', () => {
  // NAP consistency is the whole mechanism of local ranking. If the phone in
  // the markup and the phone in the contact block differ, they are two records.
  const org = node('ProfessionalService');
  assert.ok(org, 'there is no ProfessionalService node');
  for (const field of ['name', 'description', 'address', 'geo', 'telephone', 'email', 'url']) {
    assert.ok(org[field], `the business node is missing ${field}`);
  }
  const digits = (s) => s.replace(/\D/g, '');
  const phones = new Set([org.telephone, ...org.contactPoint.map((c) => c.telephone)].map(digits));
  for (const p of phones) {
    assert.ok(html.includes('tel:+' + p), `${p} is in the markup but is not a tel: link on the page`);
  }
  assert.ok(html.includes(org.email), 'the email in the markup is not on the page');
  assert.match(html, new RegExp(org.address.addressLocality), 'the locality is not on the page');
});

test('every served area is also named in body copy', () => {
  // areaServed alone ranks for nothing. The words have to be on the page, and
  // the two lists drifting apart is how that quietly stops being true.
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, ' ');
  for (const area of node('ProfessionalService').areaServed) {
    if (area['@type'] !== 'City') continue;
    assert.ok(text.includes(area.name),
      `${area.name} is in areaServed but appears nowhere in the page's text`);
  }
});

test('the offer catalog still describes a real business, not an empty shell', () => {
  // This used to compare the catalog against the visible services list. That
  // section was removed at the client's request, so there is nothing on the
  // page left to compare against.
  //
  // The catalog itself is kept on purpose. hasOfferCatalog describes what the
  // business sells, not what this page displays — unlike FAQPage, schema.org
  // does not require it to be visible — and it is the only machine-readable
  // statement of the service range left anywhere on the site. Dropping it
  // would cost the answer-engine work in §3 for nothing.
  //
  // What is guarded now is that it stays populated and well-formed, since
  // nothing visual would reveal it rotting.
  const cat = node('ProfessionalService').hasOfferCatalog;
  assert.ok(cat, 'the business node has no hasOfferCatalog');
  const groups = cat.itemListElement;
  assert.ok(Array.isArray(groups) && groups.length >= 3,
    'the catalog should keep its service groups');

  const names = [];
  for (const g of groups) {
    assert.ok(g.name, 'a catalog group has no name');
    assert.ok(Array.isArray(g.itemListElement) && g.itemListElement.length,
      `catalog group "${g.name}" is empty`);
    for (const offer of g.itemListElement) {
      const svc = offer.itemOffered;
      assert.equal(offer['@type'], 'Offer', `a member of "${g.name}" is not an Offer`);
      assert.equal(svc?.['@type'], 'Service', `an offer in "${g.name}" wraps no Service`);
      assert.ok(svc.name && svc.name.trim(), `a Service in "${g.name}" has no name`);
      names.push(svc.name);
    }
  }
  assert.ok(names.length >= 20, `only ${names.length} services declared`);
  assert.equal(new Set(names).size, names.length, 'a service is declared twice');

  // The page quotes no prices, so neither should the thing describing it.
  for (const n of names) {
    assert.doesNotMatch(n, /₹|Rs\.?\s*\d/, `"${n}" carries a price`);
  }
});

/* ---------- FAQ ---------- */

test('every FAQ answer in the markup is visible on the page', () => {
  // Structured data describing an answer the visitor cannot read is a manual
  // action, not a ranking. The wording has to be identical, not merely similar.
  // The page writes its apostrophes as &rsquo; and the JSON-LD writes them
  // straight, so both sides are flattened to one form before comparing —
  // otherwise this fails on typography rather than on drifting wording.
  const flatten = (s) => s
    .replace(/&amp;/g, '&').replace(/&mdash;/g, '—')
    .replace(/&rsquo;|[’‘]/g, "'").replace(/&#8377;/g, '₹')
    .replace(/\s+/g, ' ').trim();
  const text = flatten(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, ' '));

  const faq = node('FAQPage');
  assert.ok(faq, 'there is no FAQPage node');
  assert.ok(faq.mainEntity.length >= 5, 'a FAQ of fewer than five questions is not worth marking up');
  for (const q of faq.mainEntity) {
    assert.ok(text.includes(flatten(q.name)),
      `the question "${q.name}" is not visible on the page`);
    assert.ok(text.includes(flatten(q.acceptedAnswer.text)),
      `the answer to "${q.name}" is not visible on the page`);
  }
});

test('any client figure quoted in the FAQ is the figure the roster holds', () => {
  // The FAQ quotes Manohar's numbers as its proof, and the roster is where
  // those numbers are actually maintained. They have already drifted apart
  // once, the moment the roster was corrected — which put a stale claim into
  // both the visible copy and the structured data, where it is quotable.
  // The roster stores figures as card labels — "₹5L+" fits a 19px slot. Prose
  // spells that as "₹5 lakh", so a metric is satisfied by either form. What is
  // not allowed is a number the roster no longer holds.
  const forms = (v) => [v, v.replace(/\+$/, ''), v.replace(/L\+?$/, ' lakh')];
  const answers = node('FAQPage').mainEntity.map((q) => q.acceptedAnswer.text).join(' ');
  for (const b of brands) {
    if (!answers.includes(b.name)) continue;
    for (const [key, value] of Object.entries(b.metrics)) {
      if (!value) continue;
      assert.ok(forms(value).some((f) => answers.includes(f)),
        `the FAQ cites ${b.name} but not its current ${key} of ${value} — the roster was changed and the copy was not`);
    }
  }
});

test('no FAQ answer opens with a pronoun', () => {
  // An answer is lifted away from this page and quoted on its own. "We shoot
  // in Tamil" identifies nobody once that happens; the entity has to be inside
  // the sentence.
  for (const q of node('FAQPage').mainEntity) {
    assert.doesNotMatch(q.acceptedAnswer.text, /^(We|Our|Us|They|It)\b/,
      `"${q.name}" opens with a pronoun, so the quote loses the business's name`);
  }
});

/* ---------- crawl files ---------- */

test('robots.txt lets the search and answer engines in by name', () => {
  // Named rather than left to the wildcard: several of these crawlers treat an
  // absent rule differently from an explicit allow, and an answer engine that
  // never fetched the page cannot cite the business in an answer.
  const robots = readFileSync(join(ROOT, 'robots.txt'), 'utf8');
  for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot',
    'Google-Extended', 'Bingbot', 'Applebot-Extended', 'meta-externalagent']) {
    assert.match(robots, new RegExp('User-agent: ' + bot + '\\s*\\nAllow: /'),
      `${bot} is not explicitly allowed`);
  }
  assert.match(robots, new RegExp('Sitemap: ' + ORIGIN + '/sitemap\\.xml'));
});

test('nothing robots.txt blocks is a page we then ask to have indexed', () => {
  // A Disallow left behind after a route is deleted is harmless; one left
  // behind over a route that came back as a public page is not.
  const robots = readFileSync(join(ROOT, 'robots.txt'), 'utf8');
  const blocked = [...robots.matchAll(/^Disallow: (\S+)/gm)].map((m) => m[1]);
  const sitemap = existsSync(join(ROOT, 'sitemap.xml'))
    ? readFileSync(join(ROOT, 'sitemap.xml'), 'utf8') : '';
  for (const path of blocked) {
    assert.ok(!sitemap.includes('<loc>' + ORIGIN + path),
      `${path} is disallowed in robots.txt but listed in the sitemap`);
  }
});

test('every absolute url on the page names one origin', () => {
  // Thirteen URLs in the head carry the host: the canonical, og:url, two
  // images, and six @id/url/publisher fields in the JSON-LD. The day the site
  // moves to proof.grofastdigital.com they all change together, and a
  // find-and-replace that misses one leaves the canonical on the new host with
  // an og:url on the old — the two-entity problem the move exists to end.
  // Until then this holds them all on the current host.
  const absolute = [...html.matchAll(/https:\/\/([a-z0-9.-]*grofast[a-z0-9.-]*)/gi)]
    .map((m) => m[1]);
  assert.ok(absolute.length > 5, 'expected the canonical, OG and JSON-LD urls');
  // Two hosts are allowed alongside the canonical one, and neither is an
  // identity url — they are a link out and a resource load, so a host move
  // does not have to take them with it:
  //   www.grofastdigital.com   the brand's own site, linked to on purpose
  //   saasai.grofastdigital.com  serves the chat widget script
  const ALLOWED = new Set([
    new URL(ORIGIN).host,
    'www.grofastdigital.com',
    'saasai.grofastdigital.com',
  ]);
  for (const host of new Set(absolute)) {
    assert.ok(ALLOWED.has(host), `index.html points at an unexpected host: ${host}`);
  }
  for (const f of ['robots.txt', 'sitemap.xml']) {
    const content = readFileSync(join(ROOT, f), 'utf8');
    for (const [, host] of content.matchAll(/https:\/\/([a-z0-9.-]*grofast[a-z0-9.-]*)/gi)) {
      assert.equal(host, new URL(ORIGIN).host, `${f} names a different host`);
    }
  }
});

test('the sitemap lists the home page and nothing that asks not to be indexed', () => {
  const path = join(ROOT, 'sitemap.xml');
  assert.ok(existsSync(path), 'sitemap.xml is missing — run node tools/build-sitemap.mjs');
  const xml = readFileSync(path, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.includes(ORIGIN + '/'), 'the home page is not in the sitemap');
  assert.ok(!locs.some((l) => l.includes('edit.html')), 'the admin form is in the sitemap');

  // The canonical and the sitemap must name the same URL, or they nominate two
  // different pages as the one to index.
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  assert.ok(locs.includes(canonical), `the canonical ${canonical} is not in the sitemap`);
});

/* ---------- client videos ---------- */

test('every hosted video is described to search as a VideoObject', () => {
  // Five <video> tags with no markup are five opaque blobs to a crawler. This
  // is the strongest proof on the page, and without these nodes it counts for
  // nothing in a search result or an AI answer.
  const hosted = videos.filter((v) => v.slug);
  const marked = nodes('VideoObject');
  assert.equal(marked.length, hosted.length,
    `${hosted.length} hosted videos but ${marked.length} VideoObject nodes`);

  for (const v of hosted) {
    const n = marked.find((m) => m['@id'].endsWith('#video-' + v.slug));
    assert.ok(n, `${v.client} has no VideoObject`);
    // Google drops the rich result outright if any of these is absent.
    for (const field of ['name', 'description', 'thumbnailUrl', 'uploadDate']) {
      assert.ok(n[field], `${v.client}: VideoObject is missing ${field}`);
    }
    assert.match(n.uploadDate, /^\d{4}-\d{2}-\d{2}$/,
      `${v.client}: uploadDate must be ISO 8601`);
    assert.match(n.duration, /^PT\d+S$/, `${v.client}: duration must be ISO 8601`);
    assert.ok(n.name.includes(v.client), `${v.client}: the name does not carry the client`);
  }
});

test('a VideoObject points at files that exist, at this origin', () => {
  // A contentUrl or thumbnailUrl that 404s is worse than no markup: it gets
  // the page's video results dropped rather than merely not shown.
  for (const n of nodes('VideoObject')) {
    for (const field of ['contentUrl', 'thumbnailUrl']) {
      const url = n[field];
      assert.ok(url.startsWith(ORIGIN + '/'), `${field} is not on this origin: ${url}`);
      const path = url.slice(ORIGIN.length + 1);
      assert.ok(existsSync(join(ROOT, path)), `${field} points at a missing file: ${path}`);
    }
  }
});

test('no VideoObject puts words in a client\'s mouth', () => {
  // The testimonials are in Tamil and nobody has transcribed them. A generated
  // description must say what the video *is*, never summarise what the person
  // said — a schema description is quoted back by answer engines as though the
  // client said it.
  for (const n of nodes('VideoObject')) {
    const said = videos.find((v) => n['@id'].endsWith('#video-' + v.slug))?.says;
    if (said) continue;               // a real transcript was supplied
    assert.match(n.description, /talking on camera about working with Grofast Digital/,
      `${n.name}: description is not the neutral generated one, and no transcript was supplied`);
  }
});

test('the sitemap carries every video, and agrees with the page markup', () => {
  // On-page markup says what a video is once found; the sitemap extension is
  // what actually feeds Google's video index. Google also distrusts both if
  // the title or description differ between them, so they come from one
  // helper and this checks the two outputs still match.
  const xml = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
  const hosted = videos.filter((v) => v.slug);
  const entries = [...xml.matchAll(/<video:video>([\s\S]*?)<\/video:video>/g)].map((m) => m[1]);
  assert.equal(entries.length, hosted.length,
    `${hosted.length} hosted videos but ${entries.length} sitemap entries`);

  const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  // Doubled backslashes: this is a template literal, so `[\s\S]` would reach
  // the RegExp as `[sS]` and quietly match nothing.
  const field = (entry, tag) =>
    unescape(entry.match(new RegExp(`<video:${tag}>([\\s\\S]*?)</video:${tag}>`))?.[1] ?? '');

  for (const v of hosted) {
    const entry = entries.find((e) => field(e, 'content_loc').endsWith('/' + v.slug + '.mp4'));
    assert.ok(entry, `${v.client} has no <video:video> entry`);

    const marked = nodes('VideoObject').find((n) => n['@id'].endsWith('#video-' + v.slug));
    assert.equal(field(entry, 'title'), marked.name,
      `${v.client}: sitemap title differs from the VideoObject name`);
    assert.equal(field(entry, 'description'), marked.description,
      `${v.client}: sitemap description differs from the VideoObject description`);
    assert.equal('PT' + field(entry, 'duration') + 'S', marked.duration,
      `${v.client}: sitemap duration differs from the VideoObject duration`);

    // Google's documented caps. Over either and the entry is dropped.
    assert.ok(field(entry, 'title').length <= 100,
      `${v.client}: sitemap title is over 100 characters`);
    assert.ok(field(entry, 'description').length <= 2048,
      `${v.client}: sitemap description is over 2048 characters`);
    const secs = Number(field(entry, 'duration'));
    assert.ok(secs >= 1 && secs <= 28800, `${v.client}: duration ${secs}s is outside 1–28800`);
  }
});

test('the sitemap is XML, not HTML with angle brackets', () => {
  // One of the clients is called "Nisha & Bala". A raw ampersand does not
  // break that one entry, it makes the whole file unparseable and Search
  // Console rejects the sitemap outright.
  const xml = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
  const raw = [...xml.matchAll(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-f]+;)/gi)];
  assert.equal(raw.length, 0,
    `unescaped ampersand at offset ${raw.map((m) => m.index).join(', ')}`);
  assert.match(xml, /xmlns:video="http:\/\/www\.google\.com\/schemas\/sitemap-video\/1\.1"/,
    'the video namespace is not declared, so every video: tag is ignored');
});
