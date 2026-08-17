# "The Feed That Grew" — Grofast proof page, rebuild

Date: 2026-08-18
Status: approved design, not yet implemented

## Purpose

Replace the current Grofast client-proof page with a new, motion-led build.
Same job as today's page — prove Grofast's results to prospects and convert
them — but a completely different concept, structure and interaction model.

The organising idea: **scroll position is time.** The page re-enacts the
Manohar Electricals turnaround, so the visitor drives the growth themselves
rather than reading a claim about it.

## Decisions taken (and why)

| Decision | Choice | Reason |
|---|---|---|
| Job of the page | Unchanged: proof + convert | User: "same job, radically different execution" |
| Where novelty lives | Interaction & motion | User choice over proof-mechanism / format / art-direction |
| Motion technology | Scroll-driven CSS + Canvas 2D | Distinctive but degrades honestly; WebGL rejected as fragile on phones |
| Content strategy | One story, told deeply | Only one client story is fully verified; a single deep story beats a thin grid |
| Visual identity | Keep red/black, new everything else | Stays coherent with grofastdigital.com |

## Non-goals

- No WebGL/3D, no physics engine, no framework, no build step.
- No proprietary component runtime (see "Lessons carried in" below).
- No second case study in v1 — the design admits more later as new journeys,
  not as grid rows.
- Not a full agency site; this is the proof page only.

## Content integrity constraints

These are hard rules, not preferences. The page's persuasive power rests on
being verifiable, so anything unverified must read as pending, never as fact.

- **Verified and usable now:** Manohar & Co Electricals — 1,000 → 27,000+
  followers, 7 videos, 2.6M views, ~₹5L+ business generated, electrical retail,
  previously dormant profile.
- **Available but unverified:** 14 client logos. Usable as a roster only. No
  metrics, quotes or outcomes may be attached to any of them.
- **Not held:** testimonial quotes (none, for any client) and Instagram profile
  URLs (none verified). Until a real URL exists, no element may present itself
  as a link to a client profile.
- **Three logos are dealerships** (KTM, Mahindra, BGauss) whose actual business
  names were never supplied. They must not be captioned with the parent brand
  name, which would overstate the relationship. Either obtain the real names or
  omit them from the roster.

## The scroll narrative

Six acts. Scroll distance maps to elapsed time in the client's story.

**Act 0 — "1,000"**
Near-black stage, one enormous number: 1,000. Beneath it, factual caption:
Manohar & Co Electricals, electrical retail, dormant profile. Only faint ambient
drift moves.

**Act 1 — The seven videos** (centrepiece)
Stage pins. Scrolling advances through the seven videos one beat at a time, each
with its number, what was shot, and its views. Two elements track scroll
continuously: the follower counter climbing, and a canvas line drawing itself
left to right. Stopping scroll stops both mid-climb.

**Act 2 — "27,000"**
Counter lands, stage releases. Immediately reframed so it does not read as a
vanity metric: reach was the input (2.6M views), business was the output
(₹5L+, walk-ins quoting the reels).

**Act 3 — What we actually did**
The method told as what happened across those seven videos — scripting, shoot
direction, profile rebuild, the DM flow that caught enquiries — rather than a
generic services list.

**Act 4 — The roster**
The client logos, framed as businesses the same system runs for. No numbers
attached (see content integrity constraints). Roster size is 11 by default —
the 14 logos minus the three dealerships whose real business names are unknown
— rising to 14 if those names are supplied.

**Act 5 — The ask**
Get your growth plan.

## Technical architecture

Plain files, no build step, no framework, no proprietary runtime:

```
index.html          semantic content, readable on its own
assets/css/app.css  styling + breakpoints
assets/js/app.js    scroll engine + canvas
assets/img/         client logos (already extracted from the old bundle)
```

**Scroll engine.** Act 1 pins using CSS `position: sticky` inside a tall
container; progress is derived from how far through that container the viewport
has travelled. Native scrolling is never hijacked — scroll-jacking breaks
trackpads, phones and accessibility. One passive scroll listener feeds one
`requestAnimationFrame` loop. Animation is restricted to `transform` and
`opacity`.

**Single source of truth.** The counter and the canvas chart both read the same
progress value (0→1), so they cannot desync: the counter interpolates
1,000→27,000, the canvas draws its polyline to the same fraction.

**Canvas.** Sized in CSS pixels multiplied by `devicePixelRatio` for retina
sharpness, redrawn on `ResizeObserver`, with a reduced point count on small
screens.

**Degradation (load-bearing).** All content lives in the HTML. JavaScript only
animates what is already present. If JS fails, 404s, or is disabled, the result
is a plain, complete, readable page.

**Reduced motion.** Under `prefers-reduced-motion: reduce`, every act renders in
its final state — the counter simply reads 27,000 — and the rAF loop never
starts.

**Mobile.** A standing requirement, not a retrofit: shorter pin distance, fewer
canvas points, no hover-dependent affordances, verified from 320px upward.

## Lessons carried in from the current site

Both of these are defects found in the existing page during this session and
must not recur:

1. **Never depend on a runtime we do not control.** The current page renders
   `{{ proofTitle }}` and `{{ counter }}` literally, because its component
   runtime was shipped as gzipped bytes that were written to disk without
   decompression, so it never executed. The new build has no such runtime.
2. **Never promise a link we cannot honour.** Every case-study card on the
   current page linked to `instagram.com`'s homepage while claiming to link to
   the client's live profile. Verification affordances must render only when a
   real URL exists.

## Rollout

The new site is built on a separate branch alongside the current one. The live
URL keeps serving the existing page until the new build has been reviewed and
approved for swap. Nothing is deleted; the current page remains recoverable in
git history regardless.

## Verification

- Renders correctly with JavaScript disabled (no template syntax, no blanks).
- Counter and chart stay in sync at any scroll position, including mid-pin.
- Behaves at 320px, 390px, 768px, 1024px, 1920px.
- `prefers-reduced-motion` produces a static, complete page.
- No fabricated metric, quote, or profile link anywhere in the output.

## Open items

- Real Instagram profile URL for Manohar Electricals, to restore the
  verification link the concept depends on.
- Actual business names for the KTM, Mahindra and BGauss dealerships.
- Per-video detail for Act 1: what each of the seven videos was, and ideally
  per-video view counts. The act currently assumes this exists; if it does not,
  Act 1 compresses to fewer, broader beats.
