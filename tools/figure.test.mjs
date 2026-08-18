import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFigure, figureAt } from '../assets/js/lib/figure.js';

test('splits a figure into prefix, number and suffix', () => {
  assert.deepEqual(parseFigure('2.6M'), { prefix: '', suffix: 'M', target: 2.6, decimals: 1 });
  assert.deepEqual(parseFigure('₹5L+'), { prefix: '₹', suffix: 'L+', target: 5, decimals: 0 });
  assert.equal(parseFigure('—'), null);
});

test('a decimal figure lands on its real value, not a tenth of it', () => {
  // The bug this guards: interpolating 2.6 directly rounded it to 0..3, so the
  // animation displayed 0.3M instead of 2.6M.
  assert.equal(figureAt('2.6M', 1), '2.6M');
  assert.equal(figureAt('2.6M', 0), '0.0M');
  assert.equal(figureAt('2.6M', 0.5), '1.3M');
});

test('whole numbers keep their thousands separators', () => {
  assert.equal(figureAt('27,000', 1), '27,000');
  assert.equal(figureAt('27,000', 0.5), '13,500');
});

test('prefix and suffix survive the animation', () => {
  assert.equal(figureAt('₹5L+', 1), '₹5L+');
  assert.equal(figureAt('₹5L+', 0), '₹0L+');
});

test('a figure with no digits is returned untouched', () => {
  assert.equal(figureAt('—', 0.5), '—');
});
