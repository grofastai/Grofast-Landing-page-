import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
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

test('no served HTML links to a client profile', () => {
  for (const file of servedHtmlFiles) {
    const content = readFileSync(file, 'utf8');
    assert.equal(/instagram\.com/i.test(content), false,
      `no verified client profile URL exists yet, so no link may claim one (${relative(ROOT, file)})`);
  }
});








test('video beats are legible when the script never runs', () => {
  const css = readFileSync(new URL('../assets/css/app.css', import.meta.url), 'utf8');
  const base = css.match(/\.beat\s*\{[^}]*\}/);
  assert.ok(base, '.beat rule not found');
  assert.equal(/opacity\s*:\s*0?\.\d/.test(base[0]), false,
    '.beat must not be dimmed by default — a JS failure would hide every beat label');
  assert.ok(/\.beats\.is-live\s+\.beat\s*\{[^}]*opacity/.test(css),
    'dimming must be opt-in behind .beats.is-live');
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

test('the index lists every brand and each link resolves to a real page', () => {
  const hrefs = [...indexHtml.matchAll(/href="(brands\/[^"]+\.html)"/g)].map((m) => m[1]);
  assert.equal(hrefs.length, 14, `expected 14 brand links, found ${hrefs.length}`);
  for (const href of hrefs) {
    assert.ok(servedHtmlFiles.some((f) => relative(ROOT, f).split(sep).join('/') === href),
      `brand link points at a page that does not exist: ${href}`);
  }
});

test('the flagship page carries the verified figures exactly', () => {
  const manohar = readFileSync(join(ROOT, 'brands', 'manohar-electricals.html'), 'utf8');
  for (const fact of ['1,000', '27,000', '2.6M', '5L']) {
    assert.ok(manohar.includes(fact), `missing verified figure: ${fact}`);
  }
});

test('the scroll narrative lives on the flagship page with its hooks intact', () => {
  const manohar = readFileSync(join(ROOT, 'brands', 'manohar-electricals.html'), 'utf8');
  assert.ok(manohar.includes('id="counter"'), 'missing #counter');
  assert.ok(manohar.includes('id="arc"'), 'missing #arc');
  assert.equal((manohar.match(/data-beat="/g) || []).length, 7, 'expected 7 beats');
  const counter = manohar.match(/id="counter"[^>]*>([^<]*)</);
  assert.equal(counter[1].trim(), '27,000',
    'the counter must ship its final value so a JS failure still reads correctly');
});

test('every page whose content is not real says so', () => {
  for (const file of brandFiles) {
    const page = readFileSync(file, 'utf8');
    const isFlagship = relative(ROOT, file).includes('manohar');
    if (isFlagship) continue;
    assert.ok(page.includes('Sample — awaiting real content'),
      `${relative(ROOT, file)} carries placeholder content without the sample band`);
  }
});

test('dealerships are never presented as the parent brand itself', () => {
  for (const file of servedHtmlFiles) {
    const page = readFileSync(file, 'utf8');
    for (const brand of ['KTM', 'Mahindra', 'BGauss']) {
      const hits = [...page.matchAll(new RegExp(brand + '[^<]*', 'g'))].map((m) => m[0]);
      for (const hit of hits) {
        assert.ok(/dealership/i.test(hit),
          `${relative(ROOT, file)}: "${hit.trim()}" names a parent brand without saying dealership`);
      }
    }
  }
});
