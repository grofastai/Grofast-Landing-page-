import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countAt, formatCount } from '../assets/js/lib/counter.js';

test('starts at the verified opening figure', () => {
  assert.equal(countAt(0, 1000, 27000), 1000);
});

test('lands exactly on the verified closing figure', () => {
  assert.equal(countAt(1, 1000, 27000), 27000);
});

test('interpolates in between and returns whole followers', () => {
  assert.equal(countAt(0.5, 1000, 27000), 14000);
});

test('never returns a fractional follower', () => {
  assert.equal(Number.isInteger(countAt(0.333, 1000, 27000)), true);
});

test('formats with thousands separators', () => {
  assert.equal(formatCount(1000), '1,000');
  assert.equal(formatCount(27000), '27,000');
  assert.equal(formatCount(950), '950');
});
