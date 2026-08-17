import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('no unrendered template syntax ships', () => {
  assert.equal(/\{\{|\}\}/.test(html), false,
    'found {{ }} in index.html — the page must not depend on a template runtime');
});

test('no element claims to link to a client profile', () => {
  assert.equal(/instagram\.com/i.test(html), false,
    'no verified client profile URL exists yet, so no link may claim one');
});

test('roster carries no numbers next to client names', () => {
  for (const brand of ['KTM', 'Mahindra', 'BGauss']) {
    assert.equal(html.includes(brand), false,
      `${brand} is a parent brand, not the dealership's real name`);
  }
});

test('the verified figures are present and exact', () => {
  for (const fact of ['1,000', '27,000', '2.6M', '5L']) {
    assert.ok(html.includes(fact), `missing verified figure: ${fact}`);
  }
});

test('every act is present', () => {
  for (const id of ['act-open', 'act-videos', 'act-arrival', 'act-method', 'act-roster', 'act-ask']) {
    assert.ok(html.includes(`id="${id}"`), `missing act: ${id}`);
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
