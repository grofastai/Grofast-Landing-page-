# Grofast Digital Landing Page Redesign

Date: 2026-08-17

## Purpose

The existing landing page (`Grofast Digital - Landing Page.html`) is a single conversion-focused page for an Instagram growth agency, built and downloaded as a Claude Artifact bundle. It currently has one real case study (Manohar Electricals) and one empty "awaiting client data" slot.

The redesign repurposes the page to also serve as a **portfolio and testimonial showcase** — giving prospective clients more evidence of results before asking them to convert — while keeping the page's core promise: "proof, not promises," every claim verifiable, no fabricated testimonials.

## Scope

- Single scrolling page (not multi-page).
- Keep the current visual identity: red/black gradient brand color (`#D31229` → `#7A0A16` → `#120406`), IBM Plex Mono (labels/mono UI) + Plus Jakarta Sans (body/headline) typography, draggable card carousel and scroll-physics interactions.
- Expand the portfolio section from 1 flagship + 1 empty slot to 1 flagship + 3 example slots + 1 empty slot.
- Add a new, dedicated **testimonials** section.
- Keep the existing "growth system" services section (4 pillars) unchanged.
- Keep the existing CTA ("Get your growth plan") unchanged.

## Non-goals

- No rebrand — colors, fonts, and interaction language stay as-is.
- No multi-page navigation/routing.
- No fabricated client data presented as real or verified.

## Content integrity constraint (important)

The page's own copy claims "no stock testimonials," "every number is attached to a real client you can verify," with each real case study linking to a live Instagram profile. This constraint governs all new content:

- **Manohar Electricals** (real client) — real metrics (1K→27K followers, 7 videos), real Instagram link. **No testimonial quote exists on file yet** — the testimonials section shows their card with a "quote coming soon" state rather than an invented quote. The real quote will be dropped in when the user provides it.
- **3 new placeholder slots** are explicitly labeled as examples (e.g., "EXAMPLE — TEMPLATE SLOT"), not real, unverified clients. They:
  - Use generic archetype names (e.g., "Restaurant / Café example"), not real or real-sounding business names.
  - Show placeholder-format metrics (illustrating the card layout), not specific fabricated numbers implying real results.
  - Have no live Instagram link (disabled/absent), since there is no real profile to verify.
  - Appear in the testimonials section as example/format cards, not persuasive invented quotes attributed to a person.
- The 5th slot in the portfolio carousel stays genuinely empty ("AWAITING CLIENT DATA"), unchanged from the current page.

## Data model

A single roster array drives both the portfolio carousel and the testimonials section:

```js
{
  id: string,
  name: string,
  industry: string,
  isExample: boolean,       // true for the 3 template slots
  instagramUrl: string|null, // null for example slots
  metrics: {
    before: string|number,
    after: string|number,
    videoCount: number,
    primaryStat: string,    // e.g. "FOLLOWERS IN 7 VIDEOS"
  },
  description: string,
  quote: {
    text: string|null,
    pending: boolean,       // true = "quote coming soon" state
  }
}
```

Roster:
1. Manohar Electricals — real — Electrical Retail — 1K→27K / 7 videos — `quote.pending = true`
2. Example — Restaurant/Café archetype — `isExample = true`
3. Example — Salon & Beauty archetype — `isExample = true`
4. Example — Fitness/Gym archetype — `isExample = true`
5. Empty "AWAITING CLIENT DATA" slot — unchanged from current page

## Page structure (top to bottom)

1. **Hero** — unchanged: "We build attention that builds revenue."
2. **Brand ticker** — unchanged marquee, "BRANDS WE'VE GROWN."
3. **Portfolio / verification layer** — drag-carousel expanded to 5 slots per the roster above. Example slots are visually consistent with real cards but carry a persistent "EXAMPLE" tag/watermark so they cannot be mistaken for verified results.
4. **NEW: Testimonials** — dedicated quote section directly after the portfolio, before the services pitch. Reuses the same roster: Manohar shows "quote coming soon"; the 3 example clients show as clearly-tagged example/format cards, not invented endorsements.
5. **Growth system** — unchanged 4-pillar services section (content engine, profile optimization, paid amplification, DM/WhatsApp flows).
6. **Value props strip** — unchanged ("claims you can open in a new tab," "small volume, high hit rate," "reported in rupees").
7. **CTA** — unchanged, "Get your growth plan."

## Technical architecture

- **Single self-contained HTML file** — vanilla HTML/CSS/JS, no build step, no framework dependency. This replaces reliance on the current file's undocumented `x-dc` / `DCLogic` Artifact-runtime internals.
- **Assets**: images and font files already decoded into `S:\GROFAST DIGITAL\source\assets\` (from the original bundle) are embedded as base64 data URIs in the final HTML/CSS.
- **Interactions ported, not copied**: the drag-carousel and scroll-reveal physics (pointer capture, momentum/settle animation via `requestAnimationFrame`) are re-implemented in plain JS, using the decompiled `Component` class in `source/page.html` as a functional reference for the easing/physics behavior — not reused verbatim.
- **Build/iterate as a Claude Artifact** first, so the drag carousel, scroll animations, and layout can be checked live in a browser before finalizing.
- **Final deliverable**: export the finished self-contained HTML file into `S:\GROFAST DIGITAL\` once verified in the Artifact preview.

## Open items

- Real testimonial quote from Manohar Electricals — pending, to be supplied by the user and dropped into the `quote.text` field when available.
- No git repository exists in this project directory, so this spec is not committed to version control; it is saved as a plain file for reference.

## Testing / verification

- Visual check of the published Artifact preview: hero, brand ticker, portfolio carousel (drag + tap interactions across all 5 slots), testimonials section, services section, CTA.
- Confirm example slots are unambiguously marked and carry no live/verifiable links.
- Confirm the final exported HTML file opens correctly standalone (no external requests, matches Artifact preview).
