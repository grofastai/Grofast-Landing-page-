import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arcPoints } from '../assets/js/lib/chart.js';

const dims = { width: 300, height: 100, padding: 10 };

test('draws nothing at zero progress beyond the origin point', () => {
  const pts = arcPoints({ from: 1000, to: 27000, steps: 7, progress: 0, ...dims });
  assert.equal(pts.length, 1);
});

test('draws the full arc at full progress', () => {
  const pts = arcPoints({ from: 1000, to: 27000, steps: 7, progress: 1, ...dims });
  assert.equal(pts.length, 8);
});

test('starts at the left padding edge and ends at the right', () => {
  const pts = arcPoints({ from: 1000, to: 27000, steps: 7, progress: 1, ...dims });
  assert.equal(pts[0].x, 10);
  assert.equal(pts[pts.length - 1].x, 290);
});

test('rises: the last point sits higher on screen than the first', () => {
  const pts = arcPoints({ from: 1000, to: 27000, steps: 7, progress: 1, ...dims });
  assert.ok(pts[pts.length - 1].y < pts[0].y);
});

test('stays inside the padded box', () => {
  const pts = arcPoints({ from: 1000, to: 27000, steps: 7, progress: 1, ...dims });
  for (const p of pts) {
    assert.ok(p.y >= 10 && p.y <= 90, `y out of bounds: ${p.y}`);
    assert.ok(p.x >= 10 && p.x <= 290, `x out of bounds: ${p.x}`);
  }
});

test('grows monotonically with progress', () => {
  const a = arcPoints({ from: 1000, to: 27000, steps: 7, progress: 0.3, ...dims });
  const b = arcPoints({ from: 1000, to: 27000, steps: 7, progress: 0.9, ...dims });
  assert.ok(b.length >= a.length);
});
