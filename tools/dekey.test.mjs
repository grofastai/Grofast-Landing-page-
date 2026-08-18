import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dekey, hasPlate } from './dekey.mjs';

/** Builds an RGBA buffer from a picture drawn with single characters. */
function make(rows, palette) {
  const h = rows.length, w = rows[0].length;
  const data = new Uint8Array(w * h * 4);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    data.set(palette[ch], (y * w + x) * 4);
  }));
  return { data, w, h };
}
const ORANGE = [254, 102, 1, 255];
const BLACK = [0, 0, 0, 255];
const WHITE = [255, 255, 255, 255];
const CLEAR = [0, 0, 0, 0];

test('clears a solid plate and leaves the mark', () => {
  const { data, w, h } = make([
    'ooooo',
    'oo#oo',
    'o###o',
    'oo#oo',
    'ooooo',
  ], { o: ORANGE, '#': BLACK });
  const share = dekey(data, w, h);
  assert.ok(share > 0, 'expected the plate to be cleared');
  assert.equal(data[3], 0, 'a corner should be transparent');
  assert.equal(data[(2 * 5 + 2) * 4 + 3], 255, 'the mark should stay opaque');
});

test('leaves white enclosed inside a mark alone', () => {
  // The Ashok Missions crest is a white shield inside a coloured border, on a
  // white plate. A global colour swap would punch a hole through the shield;
  // filling inward from the border cannot reach it.
  const { data, w, h } = make([
    'wwwwww',
    'w####w',
    'w#ww#w',
    'w#ww#w',
    'w####w',
    'wwwwww',
  ], { w: WHITE, '#': BLACK });
  dekey(data, w, h);
  assert.equal(data[3], 0, 'the outer plate should be cleared');
  assert.equal(data[(2 * 6 + 2) * 4 + 3], 255, 'white inside the mark must survive');
});

test('declines when the image already has a transparent background', () => {
  const { data, w, h } = make([
    '...',
    '.#.',
    '...',
  ], { '.': CLEAR, '#': BLACK });
  assert.equal(hasPlate(data, w, h), false);
  assert.equal(dekey(data, w, h), null);
});

test('declines when the mark is the same colour as the plate', () => {
  // Clearing everything would leave a blank tile, which is worse than a plate.
  const { data, w, h } = make(['ooo', 'ooo', 'ooo'], { o: ORANGE });
  assert.equal(dekey(data, w, h), null);
});

test('acts on a mark that touches all four edges but keeps matching corners', () => {
  // The Haseeb circle fills the square, leaving only the corners as plate —
  // 55% of the border ring, which a uniformity threshold alone would refuse.
  const { data, w, h } = make([
    'ww##ww',
    'w####w',
    '######',
    '######',
    'w####w',
    'ww##ww',
  ], { w: WHITE, '#': BLACK });
  assert.equal(hasPlate(data, w, h), true);
  assert.ok(dekey(data, w, h) > 0);
  assert.equal(data[3], 0, 'the corner plate should be cleared');
  assert.equal(data[(0 * 6 + 2) * 4 + 3], 255, 'the mark must survive');
});

test('declines when the four corners disagree', () => {
  // Artwork genuinely running to the edge; filling from it would eat the mark.
  const { data, w, h } = make([
    'w###',
    '####',
    '####',
    '###w',
  ], { w: WHITE, '#': BLACK });
  assert.equal(hasPlate(data, w, h), false);
});
