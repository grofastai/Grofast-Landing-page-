import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score, resolve } from '../tools/logos.mjs';
import { brands } from '../tools/brands.mjs';

const MATCH = 0.82;

test('tolerates the spelling drift real folders have', () => {
  const pairs = [
    ['MAHENDRA.png', 'Mahindra Dealership'],       // misspelled marque
    ['GRAND SLAM.png', 'Grandslam School'],        // spacing differs
    ['TVS CHINNASAMMY.png', 'TVS Chinnasamy'],     // doubled letter
    ['AASIFE .png', 'Aasife Biriyani'],            // trailing space, partial name
    ['MANOHAR & CO .png', 'Manohar & Co'],         // ampersand and spacing
    ['NETRA EYE CARE.png', 'Sri Netra Eye Care'],  // missing prefix
    ['TINY HEARTS.png', 'Tiny Hearts Preschool'],  // missing suffix
  ];
  for (const [file, client] of pairs) {
    assert.ok(score(file, client) >= MATCH,
      `${file} should match ${client}, scored ${score(file, client).toFixed(2)}`);
  }
});

test('refuses pairings that merely look similar', () => {
  // A wrong logo on a named business is worse than no logo, so these must fail.
  const pairs = [
    ['KTM.png', 'KB'],
    ['BGAUSS.png', 'Swegass'],
    ['TOYOTA.png', 'Renault Prabha Cars'],
    ['BAJAJ.png', 'Akashkrish KTM'],
    ['MAHENDRA.png', 'Manohar & Co'],
    ['SWEGASS.png', 'Grandslam School'],
  ];
  for (const [file, client] of pairs) {
    assert.ok(score(file, client) < MATCH,
      `${file} must NOT match ${client}, scored ${score(file, client).toFixed(2)}`);
  }
});

test('no logo is claimed by two different clients', () => {
  const seen = new Map();
  for (const b of brands) {
    if (!b.logo) continue;
    assert.ok(!seen.has(b.logo),
      `${b.logo} matched both ${seen.get(b.logo)} and ${b.name}`);
    seen.set(b.logo, b.name);
  }
});

test('every match is a clear winner, not a coin toss', () => {
  for (const b of brands) {
    const r = resolve(...(b.aliases || [b.name]));
    if (!r.path) continue;
    assert.ok(r.score - r.second >= 0.02 || r.score >= 0.95,
      `${b.name}: best ${r.score.toFixed(2)} barely beats runner-up ${r.second.toFixed(2)}`);
  }
});
