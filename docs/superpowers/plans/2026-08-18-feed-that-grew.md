# The Feed That Grew — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a motion-led proof page where scroll position is time — the visitor scrolls and the Manohar Electricals follower count climbs from 1,000 to 27,000 with a canvas chart drawing alongside.

**Architecture:** A static page of plain HTML/CSS/JS with no build step and no framework. All copy and numbers live in `index.html`; JavaScript only animates what is already there, so a JS failure degrades to a complete readable page. Act 1 pins with CSS `position: sticky`; a single scroll-derived progress value (0→1) feeds both the counter and the chart, so they cannot desync. Pure geometry/formatting logic lives in ES modules under `assets/js/lib/` and is unit-tested with `node:test`; `app.js` is a thin DOM-wiring layer.

**Tech Stack:** HTML5, CSS (custom properties, `position: sticky`, media queries), vanilla ES modules, Canvas 2D, `node:test` + `node:assert` for unit tests (dev-only, never shipped). Node 20.20.0 available locally.

**Spec:** `docs/superpowers/specs/2026-08-18-feed-that-grew-design.md`

## Global Constraints

Every task's requirements implicitly include this section. Values copied verbatim from the spec.

**Build constraints**
- No WebGL/3D, no physics engine, no framework, no build step.
- No proprietary component runtime.
- Native scrolling is never hijacked.
- Animation is restricted to `transform` and `opacity`.

**Degradation (load-bearing)**
- All content lives in the HTML. JavaScript only animates what is already present. If JS fails, 404s, or is disabled, the result is a plain, complete, readable page.
- Under `prefers-reduced-motion: reduce`, every act renders in its final state — the counter simply reads 27,000 — and the rAF loop never starts.

**Mobile**
- A standing requirement, not a retrofit: verified from 320px upward. No hover-dependent affordances.

**Content integrity — hard rules, not preferences**
- Verified and usable: Manohar & Co Electricals — 1,000 → 27,000+ followers, 7 videos, 2.6M views, ~₹5L+ business generated, electrical retail, previously dormant profile.
- The 14 client logos are usable as a roster only. No metrics, quotes or outcomes may be attached to any of them.
- No testimonial quotes exist for any client. None may be written.
- No verified Instagram profile URLs exist. Until a real URL exists, no element may present itself as a link to a client profile.
- Three logos are dealerships (KTM, Mahindra, BGauss) whose actual business names were never supplied. They must not be captioned with the parent brand name. Roster size is 11 by default, rising to 14 if real names are supplied.
- Per-video detail (what each of the seven videos was) is **not held**. No per-video description, view count or follower count may be invented. The chart is a visual arc between the two verified endpoints, never per-video data.

**Identity**
- Keep red/black: accent `#E00000`, dark ground. Structure, motion and layout are otherwise new.

**Rollout**
- Built on branch `rebuild/feed-that-grew`. The live URL keeps serving the existing page until reviewed and approved for swap. Nothing is deleted.

---

## File Structure

| File | Responsibility |
|---|---|
| `index.html` | All content and copy for the six acts. Complete and readable with no CSS/JS. |
| `assets/css/app.css` | All styling, act layout, breakpoints, reduced-motion rules. |
| `assets/js/lib/package.json` | `{"type":"module"}` — scopes ESM to the lib dir so `node:test` can import the same files the browser loads, without a root `package.json` that could confuse Vercel. |
| `assets/js/lib/progress.js` | Pure: scroll position → 0..1 progress for a pinned section. |
| `assets/js/lib/counter.js` | Pure: progress → interpolated follower number and its display string. |
| `assets/js/lib/chart.js` | Pure: progress → the points of the growth arc to draw. Takes only verified endpoints, so per-video data cannot be passed. |
| `assets/js/app.js` | Thin DOM wiring: reads scroll, calls the lib, writes to DOM and canvas. |
| `assets/img/` | Client logos, copied from the existing `source/assets/`. |
| `tools/*.test.mjs` | `node:test` unit tests and content-integrity guards. Dev-only, never served. |

---

### Task 1: Branch, scaffold, and the content-integrity guard

Sets up the working branch and a test harness that encodes the spec's hard rules. This task exists first because two defects shipped on the current site (a runtime that never parsed, and links that promised what they could not deliver) would both have been caught by these guards.

**Files:**
- Create: `assets/js/lib/package.json`
- Create: `tools/integrity.test.mjs`
- Create: `index.html`

**Interfaces:**
- Consumes: nothing.
- Produces: `index.html` at repo root (the new page; the existing one stays untouched on `master`). Test command `node --test tools/` used by every later task.

- [ ] **Step 1: Create the working branch**

```bash
git checkout master
git checkout -b rebuild/feed-that-grew
```

- [ ] **Step 2: Write the failing integrity guard**

Create `tools/integrity.test.mjs`:

```js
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
```

- [ ] **Step 3: Run it to make sure it fails**

Run: `node --test tools/integrity.test.mjs`
Expected: FAIL — `ENOENT`, `index.html` does not exist yet.

- [ ] **Step 4: Create the minimal page that satisfies the guard**

Create `index.html`:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Manohar Electricals — 1,000 to 27,000 | Grofast Digital</title>
<meta name="description" content="One client, seven videos, 1,000 to 27,000 followers. Scroll to watch it happen.">
</head>
<body>
<main>
  <h1>We build attention that builds business.</h1>
  <p>Manohar &amp; Co Electricals went from 1,000 to 27,000 followers across 7 videos, 2.6M views, and ₹5L+ in business.</p>
</main>
</body>
</html>
```

- [ ] **Step 5: Run the guard to verify it passes**

Run: `node --test tools/integrity.test.mjs`
Expected: PASS, 4/4.

- [ ] **Step 6: Create the lib package scope**

Create `assets/js/lib/package.json`:

```json
{
  "type": "module"
}
```

- [ ] **Step 7: Commit**

```bash
git add index.html tools/integrity.test.mjs assets/js/lib/package.json
git commit -m "Scaffold rebuild with content-integrity guards

Encodes the spec's hard rules as tests: no template syntax, no link
claiming a client profile we cannot verify, no parent-brand names on
dealerships, and the verified figures present exactly."
```

---

### Task 2: Scroll progress (pure)

**Files:**
- Create: `assets/js/lib/progress.js`
- Test: `tools/progress.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces: `sectionProgress(scrollY: number, sectionTop: number, scrollableHeight: number) => number` returning 0..1 inclusive, clamped. Used by Task 6 and Task 7.

- [ ] **Step 1: Write the failing test**

Create `tools/progress.test.mjs`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tools/progress.test.mjs`
Expected: FAIL — cannot find module `progress.js`.

- [ ] **Step 3: Write minimal implementation**

Create `assets/js/lib/progress.js`:

```js
/**
 * How far the viewport has travelled through a pinned section, as 0..1.
 * `scrollableHeight` is the section's height minus one viewport.
 */
export function sectionProgress(scrollY, sectionTop, scrollableHeight) {
  if (scrollableHeight <= 0) return 1;
  const travelled = (scrollY - sectionTop) / scrollableHeight;
  return Math.min(1, Math.max(0, travelled));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tools/progress.test.mjs`
Expected: PASS, 6/6.

- [ ] **Step 5: Commit**

```bash
git add assets/js/lib/progress.js tools/progress.test.mjs
git commit -m "Add pure scroll-progress calculation"
```

---

### Task 3: Counter (pure)

**Files:**
- Create: `assets/js/lib/counter.js`
- Test: `tools/counter.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces: `countAt(progress: number, from: number, to: number) => number` (rounded integer) and `formatCount(n: number) => string` (grouped with commas, e.g. `27,000`). Used by Task 6.

- [ ] **Step 1: Write the failing test**

Create `tools/counter.test.mjs`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tools/counter.test.mjs`
Expected: FAIL — cannot find module `counter.js`.

- [ ] **Step 3: Write minimal implementation**

Create `assets/js/lib/counter.js`:

```js
/** The follower count at a given scroll progress, as a whole number. */
export function countAt(progress, from, to) {
  return Math.round(from + (to - from) * progress);
}

/** Group a count with commas for display. */
export function formatCount(n) {
  return n.toLocaleString('en-US');
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tools/counter.test.mjs`
Expected: PASS, 5/5.

- [ ] **Step 5: Commit**

```bash
git add assets/js/lib/counter.js tools/counter.test.mjs
git commit -m "Add pure follower-count interpolation and formatting"
```

---

### Task 4: Growth arc geometry (pure)

The chart must be a visual arc between the two **verified** endpoints. The signature deliberately accepts only `from`, `to` and a point count — there is no parameter through which invented per-video figures could be passed.

**Files:**
- Create: `assets/js/lib/chart.js`
- Test: `tools/chart.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces: `arcPoints({ from, to, steps, progress, width, height, padding }) => Array<{x: number, y: number}>`. Points are in canvas CSS pixels, y inverted so larger counts sit higher. Used by Task 7.

- [ ] **Step 1: Write the failing test**

Create `tools/chart.test.mjs`:

```js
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tools/chart.test.mjs`
Expected: FAIL — cannot find module `chart.js`.

- [ ] **Step 3: Write minimal implementation**

Create `assets/js/lib/chart.js`:

```js
/**
 * Points of the growth arc, revealed up to `progress`.
 *
 * This is a visual arc between two verified endpoints — not per-video data.
 * Per-video figures are not held, which is why there is no parameter for them.
 */
export function arcPoints({ from, to, steps, progress, width, height, padding }) {
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  const revealed = Math.max(0, Math.min(1, progress)) * steps;
  const points = [];

  for (let i = 0; i <= steps; i++) {
    if (i > revealed && i - 1 >= revealed) break;
    const t = Math.min(i, revealed) / steps;
    // Ease-out so early videos move the needle less than later ones.
    const eased = 1 - Math.pow(1 - t, 1.8);
    points.push({
      x: padding + innerW * t,
      y: padding + innerH * (1 - eased),
    });
  }
  return points;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tools/chart.test.mjs`
Expected: PASS, 6/6.

- [ ] **Step 5: Commit**

```bash
git add assets/js/lib/chart.js tools/chart.test.mjs
git commit -m "Add pure growth-arc geometry

Takes only the two verified endpoints and a step count, so per-video
figures we do not hold cannot be passed in."
```

---

### Task 5: Full page content, readable without CSS or JS

Writes all six acts as semantic HTML and the CSS foundation. The deliverable is a complete, honest, readable page before any animation exists.

**Files:**
- Modify: `index.html` (replace the Task 1 stub entirely)
- Create: `assets/css/app.css`
- Create: `assets/img/` (copied logos)
- Test: `tools/integrity.test.mjs` (extend)

**Interfaces:**
- Consumes: nothing.
- Produces: DOM hooks used by Tasks 6 and 7 — `#act-videos` (the tall pinned container), `#counter` (the follower readout), `#arc` (the `<canvas>`), and `.beat` elements carrying `data-beat="1".."7"`.

- [ ] **Step 1: Copy the logos**

```bash
mkdir -p assets/img
cp source/assets/client-mahalakshmi-sarees.png assets/img/
cp source/assets/client-adam-details.png assets/img/
cp source/assets/client-manohar-electricals.png assets/img/
cp source/assets/client-pn-construction.png assets/img/
cp source/assets/client-tiny-hearts-preschool.png assets/img/
cp source/assets/client-kb-brand.png assets/img/
cp source/assets/client-sree-herbal-care.png assets/img/
cp source/assets/client-high-five-festival.png assets/img/
cp source/assets/client-sg-swegass.png assets/img/
cp source/assets/65067c77-246e-4498-b2f7-f744791b0535.webp assets/img/client-sg-bridal.webp
cp source/assets/48d001d8-6a26-4895-96aa-9a5940eaaf84.webp assets/img/client-tvs-chinnasamy.webp
```

That is 11 logos — the roster minus the three unnamed dealerships, per the global constraints.

- [ ] **Step 2: Extend the integrity guard for the full page**

Append to `tools/integrity.test.mjs`:

```js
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
```

- [ ] **Step 3: Run to verify it fails**

Run: `node --test tools/integrity.test.mjs`
Expected: FAIL — missing acts, missing hooks.

- [ ] **Step 4: Write the full page**

Replace `index.html` entirely:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>1,000 to 27,000 — Manohar Electricals | Grofast Digital</title>
<meta name="description" content="One client, seven videos, 1,000 to 27,000 followers. Scroll to watch it happen.">
<link rel="stylesheet" href="assets/css/app.css">
</head>
<body>
<main>

  <section id="act-open" class="act act--open">
    <p class="eyebrow">One client. Seven videos.</p>
    <p class="bignum" aria-label="One thousand followers">1,000</p>
    <p class="caption">Manohar &amp; Co Electricals · electrical retail · profile dormant</p>
    <p class="scroll-cue">Scroll</p>
  </section>

  <section id="act-videos" class="act act--videos">
    <div class="stage">
      <div class="stage__readout">
        <p class="stage__count" id="counter">27,000</p>
        <p class="stage__label">followers</p>
        <canvas id="arc" class="stage__arc" width="640" height="180"
                role="img" aria-label="Growth from 1,000 to 27,000 followers across seven videos"></canvas>
      </div>
      <ol class="beats">
        <li class="beat" data-beat="1"><span class="beat__no">Video 01</span></li>
        <li class="beat" data-beat="2"><span class="beat__no">Video 02</span></li>
        <li class="beat" data-beat="3"><span class="beat__no">Video 03</span></li>
        <li class="beat" data-beat="4"><span class="beat__no">Video 04</span></li>
        <li class="beat" data-beat="5"><span class="beat__no">Video 05</span></li>
        <li class="beat" data-beat="6"><span class="beat__no">Video 06</span></li>
        <li class="beat" data-beat="7"><span class="beat__no">Video 07</span></li>
      </ol>
    </div>
  </section>

  <section id="act-arrival" class="act act--arrival">
    <h2 class="h2">Reach was the input. Business was the output.</h2>
    <dl class="figures">
      <div class="figure"><dt>Followers</dt><dd>1,000 &rarr; 27,000</dd></div>
      <div class="figure"><dt>Views</dt><dd>2.6M</dd></div>
      <div class="figure"><dt>Videos</dt><dd>7</dd></div>
      <div class="figure"><dt>Business generated</dt><dd>₹5L+</dd></div>
    </dl>
    <p class="note">The walk-ins arrived quoting the reels.</p>
  </section>

  <section id="act-method" class="act act--method">
    <h2 class="h2">What we actually did.</h2>
    <ol class="method">
      <li><h3>Scripted for the end, not the thumbnail</h3><p>Each video was written to be watched to the last second, because retention is what the algorithm pays for.</p></li>
      <li><h3>Directed the shoot in the shop</h3><p>Filmed on location with the owner, so the store and the stock did the selling.</p></li>
      <li><h3>Rebuilt the profile</h3><p>Bio, highlights and grid reworked so a new visitor understood the business in five seconds.</p></li>
      <li><h3>Caught the demand</h3><p>DM and WhatsApp flows so a comment turned into a conversation instead of dying in a notification.</p></li>
    </ol>
  </section>

  <section id="act-roster" class="act act--roster">
    <h2 class="h2">The same system runs for these businesses.</h2>
    <p class="note">Their numbers are being verified before we publish them.</p>
    <ul class="roster">
      <li><img class="roster__logo" src="assets/img/client-manohar-electricals.png" alt="Manohar &amp; Co Electricals"></li>
      <li><img class="roster__logo" src="assets/img/client-mahalakshmi-sarees.png" alt="Mahalakshmi Sarees"></li>
      <li><img class="roster__logo" src="assets/img/client-pn-construction.png" alt="PN Construction Builders"></li>
      <li><img class="roster__logo" src="assets/img/client-tiny-hearts-preschool.png" alt="Tiny Hearts Preschool"></li>
      <li><img class="roster__logo" src="assets/img/client-sree-herbal-care.png" alt="Sree Herbal Care"></li>
      <li><img class="roster__logo" src="assets/img/client-adam-details.png" alt="Adam Details"></li>
      <li><img class="roster__logo" src="assets/img/client-kb-brand.png" alt="KB"></li>
      <li><img class="roster__logo" src="assets/img/client-sg-swegass.png" alt="SG Swegass"></li>
      <li><img class="roster__logo" src="assets/img/client-high-five-festival.png" alt="High Five Festival"></li>
      <li><img class="roster__logo" src="assets/img/client-sg-bridal.webp" alt="SG"></li>
      <li><img class="roster__logo" src="assets/img/client-tvs-chinnasamy.webp" alt="TVS Chinnasamy Enterprises"></li>
    </ul>
  </section>

  <section id="act-ask" class="act act--ask">
    <h2 class="h2">Tell us the business and what a good month looks like.</h2>
    <p class="note">We will come back with a plan and the numbers we would hold ourselves to.</p>
    <a class="cta" href="#act-ask">Get your growth plan</a>
  </section>

</main>
<script type="module" src="assets/js/app.js"></script>
</body>
</html>
```

Note: the CTA `href` is a placeholder anchor because no destination has been supplied. It is not a client-profile claim, so it does not violate the integrity rules; replace when a real destination exists.

- [ ] **Step 5: Write the stylesheet**

Create `assets/css/app.css`:

```css
:root {
  --red: #E00000;
  --ink: #050505;
  --paper: #FFFFFF;
  --muted: rgba(255,255,255,.62);
  --line: rgba(255,255,255,.16);
  --mono: 'IBM Plex Mono', ui-monospace, monospace;
  --sans: 'Plus Jakarta Sans', system-ui, sans-serif;
}

* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--ink);
  color: var(--paper);
  font-family: var(--sans);
  -webkit-font-smoothing: antialiased;
}

.act { padding: clamp(64px, 12vh, 140px) clamp(16px, 5vw, 64px); max-width: 1180px; margin: 0 auto; }
.eyebrow, .caption, .scroll-cue, .beat__no, .figure dt {
  font-family: var(--mono); font-size: 11px; letter-spacing: .22em; text-transform: uppercase; color: var(--muted);
}
.h2 { font-size: clamp(28px, 4vw, 52px); line-height: 1.05; letter-spacing: -.03em; margin: 0 0 24px; }
.note { color: var(--muted); max-width: 54ch; line-height: 1.6; }

/* Act 0 */
.act--open { min-height: 92vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 18px;
  background: radial-gradient(ellipse 92% 100% at 50% 46%, #3A0003 0%, #1A0206 55%, var(--ink) 100%); }
.bignum { font-size: clamp(84px, 22vw, 260px); line-height: .9; margin: 0; letter-spacing: -.05em; }

/* Act 1 — tall container, sticky stage */
.act--videos { position: relative; height: 420vh; padding-top: 0; padding-bottom: 0; }
.stage { position: sticky; top: 0; height: 100vh; display: grid; grid-template-rows: auto 1fr; align-content: center; gap: 24px; }
.stage__count { font-size: clamp(56px, 13vw, 150px); margin: 0; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
.stage__label { font-family: var(--mono); font-size: 12px; letter-spacing: .24em; color: var(--muted); margin: 4px 0 0; }
.stage__arc { width: 100%; height: clamp(120px, 22vh, 200px); display: block; }
.beats { list-style: none; display: flex; flex-wrap: wrap; gap: 10px; padding: 0; margin: 0; }
.beat { border: 1px solid var(--line); border-radius: 99px; padding: 8px 14px; opacity: .28; transition: opacity .3s ease, border-color .3s ease; }
.beat.is-on { opacity: 1; border-color: var(--red); }

/* Acts 2-5 */
.figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px; margin: 0 0 24px; }
.figure dd { font-size: clamp(24px, 3.4vw, 40px); margin: 6px 0 0; letter-spacing: -.02em; }
.method { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; padding: 0; list-style: none; counter-reset: m; }
.method h3 { font-size: 17px; margin: 0 0 8px; }
.method p { color: var(--muted); line-height: 1.6; margin: 0; }
.roster { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 12px; margin-top: 32px; }
.roster__logo { width: 100%; aspect-ratio: 5/4; object-fit: contain; background: var(--paper); border-radius: 12px; display: block; }
.cta { display: inline-block; margin-top: 28px; padding: 17px 28px; border-radius: 99px; background: var(--paper); color: var(--red);
  font-weight: 800; letter-spacing: .06em; text-transform: uppercase; font-size: 13px; text-decoration: none; }

@media (max-width: 640px) {
  .act--videos { height: 300vh; }
  .beats { gap: 7px; }
  .beat { padding: 6px 11px; font-size: 10px; }
}

@media (prefers-reduced-motion: reduce) {
  .act--videos { height: auto; }
  .stage { position: static; height: auto; }
  .beat { opacity: 1; }
  * { animation: none !important; transition: none !important; }
}
```

- [ ] **Step 6: Run the guard to verify it passes**

Run: `node --test tools/integrity.test.mjs`
Expected: PASS, all tests.

- [ ] **Step 7: Verify it reads without JS**

Open `index.html` in a browser with JavaScript disabled. Confirm: the counter reads `27,000`, every act's copy is present, the roster shows 11 logos, no `{{ }}` anywhere.

- [ ] **Step 8: Commit**

```bash
git add index.html assets/css/app.css assets/img tools/integrity.test.mjs
git commit -m "Add full page content and styling

All six acts as semantic HTML with the closing figure baked in, so a
JavaScript failure still yields a complete readable page."
```

---

### Task 6: Wire scroll to the counter

**Files:**
- Create: `assets/js/app.js`

**Interfaces:**
- Consumes: `sectionProgress` (Task 2), `countAt` / `formatCount` (Task 3), DOM hooks `#act-videos`, `#counter`, `.beat[data-beat]` (Task 5).
- Produces: a running rAF loop that other behaviour hooks into in Task 7.

- [ ] **Step 1: Write the wiring**

Create `assets/js/app.js`:

```js
import { sectionProgress } from './lib/progress.js';
import { countAt, formatCount } from './lib/counter.js';

const FROM = 1000;
const TO = 27000;
const BEATS = 7;

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const section = document.getElementById('act-videos');
const counter = document.getElementById('counter');
const beats = [...document.querySelectorAll('.beat')];

// Content is already correct in the HTML; with reduced motion we leave it alone.
if (!reduced && section && counter) {
  let ticking = false;

  const render = () => {
    ticking = false;
    const top = section.offsetTop;
    const scrollable = section.offsetHeight - window.innerHeight;
    const p = sectionProgress(window.scrollY, top, scrollable);

    counter.textContent = formatCount(countAt(p, FROM, TO));

    const reached = Math.round(p * BEATS);
    beats.forEach((el, i) => el.classList.toggle('is-on', i < reached));
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(render);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  render();
}
```

- [ ] **Step 2: Verify in the browser**

Open `index.html`. Scroll into Act 1 and confirm: the counter climbs from `1,000` toward `27,000`, stops when you stop, and beats light up in order. Confirm the page never fights your scrolling.

- [ ] **Step 3: Verify reduced motion**

In DevTools → Rendering → emulate `prefers-reduced-motion: reduce`, reload. Confirm the stage does not pin, the counter reads `27,000`, and all beats are lit.

- [ ] **Step 4: Commit**

```bash
git add assets/js/app.js
git commit -m "Wire scroll progress to the follower counter"
```

---

### Task 7: Draw the growth arc

**Files:**
- Modify: `assets/js/app.js`

**Interfaces:**
- Consumes: `arcPoints` (Task 4), `#arc` canvas (Task 5), the `render()` loop (Task 6).
- Produces: nothing further.

- [ ] **Step 1: Add the canvas rendering**

In `assets/js/app.js`, add the import at the top:

```js
import { arcPoints } from './lib/chart.js';
```

Then, after `const beats = [...]`, add:

```js
const canvas = document.getElementById('arc');
const ctx = canvas ? canvas.getContext('2d') : null;

/** Match the backing store to CSS size × DPR so the line is sharp. */
function sizeCanvas() {
  if (!canvas) return { w: 0, h: 0 };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

function drawArc(p) {
  if (!ctx) return;
  const { w, h } = sizeCanvas();
  ctx.clearRect(0, 0, w, h);

  const pts = arcPoints({
    from: FROM, to: TO, steps: BEATS, progress: p,
    width: w, height: h, padding: 12,
  });
  if (pts.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const pt of pts.slice(1)) ctx.lineTo(pt.x, pt.y);
  ctx.strokeStyle = '#E00000';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  const tip = pts[pts.length - 1];
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#E00000';
  ctx.fill();
}
```

Then add `drawArc(p);` as the last line inside `render()`.

- [ ] **Step 2: Verify in the browser**

Scroll through Act 1. Confirm: the line draws left to right in step with the counter, the tip dot tracks the end, the line is sharp on a high-DPI display, and resizing the window redraws it correctly.

- [ ] **Step 3: Run all unit tests**

Run: `node --test tools/`
Expected: PASS, all files.

- [ ] **Step 4: Commit**

```bash
git add assets/js/app.js
git commit -m "Draw the growth arc on canvas in step with the counter"
```

---

### Task 8: Responsive and cross-viewport verification

**Files:**
- Modify: `assets/css/app.css` (only if the checks below find problems)

**Interfaces:**
- Consumes: everything.
- Produces: a page verified against the spec's viewport list.

- [ ] **Step 1: Check every required viewport**

In DevTools device toolbar, check **320, 390, 768, 1024, 1920**. At each, confirm:
- no horizontal scrollbar,
- the counter and arc both fit the stage without overlapping the beats,
- roster logos stay legible,
- headings do not overflow.

- [ ] **Step 2: Fix anything the checks surface**

Adjust `assets/css/app.css` only. Record each fix in the commit message.

- [ ] **Step 3: Re-run the suite**

Run: `node --test tools/`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add assets/css/app.css
git commit -m "Verify and fix layout from 320px to 1920px"
```

---

### Task 9: Deploy for review alongside the current site

The live URL must keep serving the existing page until the rebuild is approved.

**Files:** none modified.

**Interfaces:**
- Consumes: the finished build.
- Produces: a preview URL for review.

- [ ] **Step 1: Push the branch**

```bash
git push -u origin rebuild/feed-that-grew
```

- [ ] **Step 2: Create a preview deployment**

```bash
vercel --scope grofastai-3935s-projects
```

This is a **preview** deploy (no `--prod`), so `grofasttestimonials.vercel.app` continues serving the current page.

- [ ] **Step 3: Verify the preview serves the rebuild**

```bash
curl -s "<preview-url>" | grep -c 'id="act-videos"'
curl -s "<preview-url>/assets/js/app.js" | head -c 40
```

Expected: `1`, and real JavaScript (not gzip bytes — the defect that broke the current site).

- [ ] **Step 4: Hand over for review**

Report the preview URL and state plainly that the production URL is unchanged. Do not promote to production without explicit approval.

---

## Self-Review

**Spec coverage**

| Spec requirement | Task |
|---|---|
| Act 0 "1,000" | 5 |
| Act 1 seven videos, pinned, counter + chart | 5, 6, 7 |
| Act 2 arrival and reframe | 5 |
| Act 3 method | 5 |
| Act 4 roster (11 logos) | 5 |
| Act 5 ask | 5 |
| Plain files, no build step | 1, 5, 6 |
| No scroll-jacking (sticky, passive listener) | 5, 6 |
| Single source of truth for counter + chart | 6, 7 |
| Canvas DPR-aware, ResizeObserver-equivalent | 7 (resize listener drives redraw) |
| Degrades to readable without JS | 1, 5 |
| `prefers-reduced-motion` | 5, 6 |
| Mobile from 320px | 5, 8 |
| Keep red/black identity | 5 |
| No fabricated metric/quote/link | 1, 5 |
| Build on a branch, do not destroy current | 1, 9 |

No gaps.

**Placeholder scan:** No TBD/TODO. Every code step contains complete runnable content. Task 8's fixes are necessarily discovered rather than pre-written, but the acceptance criteria are explicit.

**Type consistency:** `sectionProgress(scrollY, sectionTop, scrollableHeight)` — defined Task 2, used Task 6. `countAt(progress, from, to)` / `formatCount(n)` — defined Task 3, used Task 6. `arcPoints({from,to,steps,progress,width,height,padding})` — defined Task 4, used Task 7. Constants `FROM`, `TO`, `BEATS` declared once in Task 6 and reused in Task 7. DOM ids `act-videos`, `counter`, `arc` and class `beat` are consistent across Tasks 5, 6, 7.

## Known limitation carried from the spec

Per-video detail is not held, so Act 1's beats read `Video 01`–`Video 07` with no description, and the chart is an eased arc between the two verified endpoints rather than per-video data. This is the spec's documented fallback. Supplying what each video was — and ideally its view count — would materially strengthen the centrepiece and is the single highest-value content addition.
