# Grofast proof site

Static HTML/CSS/JS. No framework. Everything on the page is generated from two
places: the image folders, and one roster file.

Live: https://grofasttestimonials.vercel.app

## The only two things you edit

| To change | Edit |
|---|---|
| Any logo | `IMAGES/MAIN BRANDS/` or `IMAGES/ALL BRANDS LOGO/` |
| A client's name, story, metrics or link | `tools/brands.mjs` |

Push, and the site rebuilds itself. Nothing else needs touching.

## Swapping or adding a logo

Drop the file into `IMAGES/MAIN BRANDS/` and push. Any size — the build resizes
to 400px wide. Delete a file and it disappears from the site.

**The filename is how a logo finds its client.** `MANOHAR & CO .png` matches the
client named `Manohar & Co`: case, spaces, `&` and punctuation are all ignored.
If a file's name does not match a client, add an alias to that client's
`aliases` list in `tools/brands.mjs`.

A client with no matching file shows its initials rather than borrowing another
brand's mark. That is deliberate — a wrong logo on a named business is worse
than no logo.

`IMAGES/ALL BRANDS LOGO/` feeds the auto-scrolling strip. Its heading counts the
files, so it stays correct as the folder grows.

## Filling in a client

Open `tools/brands.mjs`. Each client looks like this:

```js
{ slug: 'adam-details', name: 'Adam Details', industry: 'Car detailing',
  about: 'Car detailing studio in Pochampalli.',
  aliases: ['Adam Details'],
  profile: 'https://www.instagram.com/adamdetails_5k_pochampalli' },
```

To publish results, add a `story` and fill the `metrics`:

```js
  story: 'Six reels shot in the unit. The booking DMs started on the third.',
  metrics: { startFollowers: '1,200', nowFollowers: '18,400',
             highestViews: '412K', totalViews: '900K', revenue: '₹2L' },
  sample: false,
```

Leave anything you do not have as `null` — it renders as `—` rather than an
invented number. While `story` is empty the page says so plainly, and the card
carries a "Results not published yet" band.

Order in the file is the order on the page: newest client first.

`CONTENT-NEEDED.md` lists exactly what is still missing, per client. It is
generated, so it can never disagree with the data.

## Commands

```bash
npm install            # once, for the image resizer
npm run build          # regenerate everything
npm test               # 45 checks
```

`npm run build` is also Vercel's build command, so a push is enough. Run it
locally only if you want to preview before pushing — the generated images are
not committed, so a fresh clone needs one build before `index.html` looks right.

## What the tests protect

These exist because each one has already caught a real mistake:

- No page ships unrendered `{{ }}` template syntax.
- Every Instagram link points at an actual profile, never the site's homepage.
- No client is captioned as a bare manufacturer (`Akashkrish KTM` is fine; `KTM` is not).
- A client with no results still says so, rather than looking finished.
- No logo file is used for two different clients.
- No page is served for a client who has been removed from the roster.
- Text clears WCAG contrast on both the dark and light grounds.
- The page stays complete and readable with JavaScript disabled.

## Layout

```
index.html          hero, logo strip, brand carousel, method, CTA
brands/*.html       one per client — generated, do not edit by hand
assets/css/app.css  all styling
assets/js/          site.js (motion), app.js (scroll counter), lib/ (pure, tested)
tools/              generators, roster, tests
IMAGES/             the folders you edit
```
