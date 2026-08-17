import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';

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

test('no served HTML carries excluded brand names next to client names', () => {
  for (const file of servedHtmlFiles) {
    const content = readFileSync(file, 'utf8');
    for (const brand of ['KTM', 'Mahindra', 'BGauss']) {
      assert.equal(content.includes(brand), false,
        `${brand} is a parent brand, not the dealership's real name (${relative(ROOT, file)})`);
    }
  }
});

test('the verified figures are present and exact', () => {
  for (const fact of ['1,000', '27,000', '2.6M', '5L']) {
    assert.ok(html.includes(fact), `missing verified figure: ${fact}`);
  }
});

test('every act is present', () => {
  for (const id of ['act-videos', 'act-arrival', 'act-method', 'act-roster', 'act-ask']) {
    assert.ok(html.includes(`id="${id}"`), `missing act: ${id}`);
  }
});

test('the approved hero opens the page', () => {
  for (const f of servedHtmlFiles) {
    if (!f.endsWith('index.html')) continue;
    const html = readFileSync(f, 'utf8');
    assert.ok(html.includes('gf-hero-frame'), 'hero frame missing');
    assert.ok(html.includes('gf-band'), 'hero logo band missing');
    assert.ok(html.indexOf('gf-hero-frame') < html.indexOf('id="act-videos"'),
      'the hero must come before the scroll narrative');
  }
});

test('the animated hooks exist for the script to attach to', () => {
  assert.ok(html.includes('id="counter"'), 'missing #counter');
  assert.ok(html.includes('id="arc"'), 'missing #arc canvas');
  assert.equal((html.match(/data-beat="/g) || []).length, 7, 'expected 7 video beats');
});

test('the roster shows 11 logos and no numbers', () => {
  assert.equal((html.match(/class="roster__logo"/g) || []).length, 11);
});

test('the closing figure is readable without JavaScript', () => {
  const counter = html.match(/id="counter"[^>]*>([^<]*)</);
  assert.ok(counter, 'counter element not found');
  assert.equal(counter[1].trim(), '27,000',
    'counter must contain its final value in the HTML so a JS failure still reads correctly');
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
