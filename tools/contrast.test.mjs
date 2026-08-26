import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/app.css', import.meta.url), 'utf8');

/** Read a custom property's hex value out of the stylesheet. */
function token(name) {
  // Parsed by hand rather than by regex: escape sequences do not survive being
  // written through a shell heredoc, and a mangled \s silently matches nothing.
  const at = css.indexOf('--' + name + ':');
  assert.ok(at !== -1, `token --${name} not found in app.css`);
  const hex = css.slice(at).match(/#[0-9A-Fa-f]{6}/);
  assert.ok(hex, `token --${name} has no hex value`);
  return hex[0];
}

const channel = (c) => (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const ink = token('band-ink');
const paper = token('band-paper');
const WHITE = '#FFFFFF';

test('body text clears 4.5:1 on both grounds', () => {
  assert.ok(contrast(paper, ink) >= 4.5, `paper on ink is ${contrast(paper, ink).toFixed(2)}`);
  assert.ok(contrast(ink, paper) >= 4.5, `ink on paper is ${contrast(ink, paper).toFixed(2)}`);
});

test('muted text clears 4.5:1 on paper and on white cards', () => {
  const muted = token('paper-muted');
  assert.ok(contrast(muted, paper) >= 4.5, `muted on paper is ${contrast(muted, paper).toFixed(2)}`);
  assert.ok(contrast(muted, WHITE) >= 4.5, `muted on white is ${contrast(muted, WHITE).toFixed(2)}`);
});

test('small red labels clear 4.5:1 on the ground they are used against', () => {
  // Brand red alone fails here, which is why ground-specific variants exist.
  const onInk = token('red-on-ink');
  const onPaper = token('red-on-paper');
  assert.ok(contrast(onInk, ink) >= 4.5, `red-on-ink is ${contrast(onInk, ink).toFixed(2)}`);
  assert.ok(contrast(onPaper, paper) >= 4.5, `red-on-paper is ${contrast(onPaper, paper).toFixed(2)}`);
  assert.ok(contrast(onPaper, WHITE) >= 4.5, `red-on-paper on white is ${contrast(onPaper, WHITE).toFixed(2)}`);
});

test('brand red still clears 3:1 for large display text', () => {
  const red = token('red');
  assert.ok(contrast(red, ink) >= 3, `brand red on ink is ${contrast(red, ink).toFixed(2)}`);
  assert.ok(contrast(red, paper) >= 3, `brand red on paper is ${contrast(red, paper).toFixed(2)}`);
});

test('the process band ground carries its own copy and line', () => {
  // .band--process paints a warmer paper than --band-paper and does it with a
  // literal, so token() cannot see it and every test above silently checks the
  // wrong ground. The band sets step copy in --paper-muted and the numerals,
  // notes and the curve itself in --red-on-paper, and the muted pair is the
  // tight one: it clears by less than half a point, so a further nudge to the
  // paper breaks it without anything else noticing.
  const at = css.indexOf('.band--process {');
  assert.ok(at !== -1, '.band--process rule not found');
  const ground = (css.slice(at, css.indexOf('}', at))
    .match(/background-color:\s*(#[0-9A-Fa-f]{6})/) || [])[1];
  assert.ok(ground, '.band--process sets no background-color');

  const muted = token('paper-muted');
  const onPaper = token('red-on-paper');
  for (const [name, fg] of [['titles', ink], ['step copy', muted], ['red', onPaper]]) {
    assert.ok(contrast(fg, ground) >= 4.5,
      `${name} on the process ground is ${contrast(fg, ground).toFixed(2)}`);
  }
});

test('band tokens do not collide with the page palette', () => {
  // --ink/--paper are the dark page's own tokens, consumed for body text and
  // card grounds. The light bands must not redefine them.
  const roots = css.match(/:root\s*\{[^}]*\}/g) || [];
  for (const block of roots.slice(1)) {
    for (const name of ['--ink', '--paper']) {
      assert.ok(!new RegExp(name + '\s*:').test(block),
        `a later :root redefines ${name}, silently changing the whole page`);
    }
  }
});

test('the hero accent word reads against whatever is behind it', () => {
  // It once did not. "business." was set in the brand red on a red ground and
  // measured 1.11:1 — the key word of the headline was invisible, and stayed
  // that way through every screenshot until the page was rendered and sampled.
  //
  // The word now sits on its own white plate rather than taking a colour from
  // the gradient, so the pair to measure is the mark's own background and
  // foreground. The guarantee is unchanged: the word the headline turns on has
  // to be readable against the thing directly behind it.
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /easier to <span class="hero-mark">/,
    'the hero accent span is missing');

  const mark = css.match(/\.hero-mark \{[^}]*\}/);
  assert.ok(mark, '.hero-mark rule is missing');
  const bg = mark[0].match(/background:\s*(#[0-9A-Fa-f]{6})/);
  const fg = mark[0].match(/color:\s*(#[0-9A-Fa-f]{6})/);
  assert.ok(bg && fg, '.hero-mark must set both its background and its colour');

  const ratio = contrast(fg[1], bg[1]);
  assert.ok(ratio >= 3,
    `hero mark ${fg[1]} on ${bg[1]} is ${ratio.toFixed(2)}, needs 3 for large text`);
});

test('the videos band keeps its text legible against the red', () => {
  // A red kicker on a red ground is exactly what made the hero's accent word
  // unreadable, so this band sets its own pale kicker. Only the brightest stop
  // matters: that is where text and ground are closest.
  const band = css.match(/\.band--videos \{[^}]*\}/);
  assert.ok(band, '.band--videos rule is missing');
  const stops = [...band[0].matchAll(/#[0-9A-Fa-f]{6}/g)].map((m) => m[0]);
  assert.ok(stops.length, 'the videos band has no colour stops');

  const kickerRule = css.match(/\.band--videos \.kicker \{[^}]*\}/);
  assert.ok(kickerRule, 'the videos band must set its own kicker colour');
  const kicker = kickerRule[0].match(/#[0-9A-Fa-f]{6}/)[0];

  // The muted note is white at 62% over the ground, so blend before measuring.
  const over = (stop) => {
    const mix = [0, 1, 2].map((i) =>
      Math.round(0.62 * 255 + 0.38 * parseInt(stop.slice(1 + i * 2, 3 + i * 2), 16)));
    return '#' + mix.map((v) => v.toString(16).padStart(2, '0')).join('');
  };

  for (const stop of stops) {
    for (const [name, colour] of [['kicker', kicker], ['heading', WHITE], ['note', over(stop)]]) {
      const ratio = contrast(colour, stop);
      assert.ok(ratio >= 4.5,
        `${name} ${colour} on gradient stop ${stop} is ${ratio.toFixed(2)}, needs 4.5`);
    }
  }
});
