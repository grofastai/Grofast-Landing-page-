import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lightenForDark, needsLightening } from './on-dark.mjs';

function buf(pixels) {
  const data = new Uint8Array(pixels.length * 4);
  pixels.forEach((px, i) => data.set(px, i * 4));
  return data;
}
const BLACK = [10, 10, 10, 255];
const GREY = [70, 70, 70, 255];
const RED = [200, 20, 20, 255];
const WHITE = [250, 250, 250, 255];
const CLEAR = [0, 0, 0, 0];

test('lightens a black greyscale mark', () => {
  const data = buf([BLACK, GREY, BLACK, CLEAR]);
  assert.equal(lightenForDark(data, 2, 2), true);
  assert.ok(data[0] > 200, 'black should come out light');
  assert.equal(data[15], 0, 'transparent pixels stay transparent');
});

test('leaves a coloured mark alone', () => {
  // Dark red still reads on black, and inverting it would make it cyan —
  // a brand's colour is not ours to change.
  const data = buf([RED, RED, RED, CLEAR]);
  assert.equal(needsLightening(data, 2, 2), false);
  assert.equal(lightenForDark(data, 2, 2), false);
  assert.equal(data[0], 200);
});

test('leaves a greyscale mark that is already light', () => {
  const data = buf([WHITE, WHITE, GREY, CLEAR]);
  assert.equal(lightenForDark(data, 2, 2), false);
});

test('ignores fully transparent images', () => {
  const data = buf([CLEAR, CLEAR]);
  assert.equal(needsLightening(data, 2, 1), false);
});
