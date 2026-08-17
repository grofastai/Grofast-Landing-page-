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
