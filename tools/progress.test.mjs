import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sectionProgress } from '../assets/js/lib/progress.js';

test('is 0 before the section is reached', () => {
  assert.equal(sectionProgress(0, 500, 1000), 0);
});

test('is 0 at the exact moment the section pins', () => {
  assert.equal(sectionProgress(500, 500, 1000), 0);
});

test('is 0.5 halfway through the scrollable distance', () => {
  assert.equal(sectionProgress(1000, 500, 1000), 0.5);
});

test('is 1 at the end of the scrollable distance', () => {
  assert.equal(sectionProgress(1500, 500, 1000), 1);
});

test('clamps to 1 past the end', () => {
  assert.equal(sectionProgress(9999, 500, 1000), 1);
});

test('returns 1 when there is no scrollable distance', () => {
  assert.equal(sectionProgress(500, 500, 0), 1);
});
