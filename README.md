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
it. Delete a file and it disappears from the site.

Each folder is resized to what it actually needs at 2x, not to one number for
all of them: 400px for `MAIN BRANDS` (brand cards and the case-study hero),
260px for `ALL BRANDS LOGO` (the strip never draws a logo wider than 124px),
200px for the brand assets (a 44px mark and 48px icons).

**The filename is how a logo finds its client.** `MANOHAR & CO .png` matches the
client named `Manohar & Co`: case, spaces, `&` and punctuation are all ignored.
If a file's name does not match a client, add an alias to that client's
`aliases` list in `tools/brands.mjs`.

A client with no matching file shows its initials rather than borrowing another
brand's mark. That is deliberate — a wrong logo on a named business is worse
than no logo.

`IMAGES/ALL BRANDS LOGO/` feeds the auto-scrolling strip. Its heading counts the
files, so it stays correct as the folder grows.

### One thing the build does to your logos

Logos are copied through as drawn. A mark supplied on a white or coloured plate
keeps its plate — that is how the file was given to us, and it is not ours to
change.

The single exception is the scrolling strip, which runs on black. A logo drawn
in black on a transparent background is not dim there, it is invisible, and
four of them were. Those are inverted so they show up. The rule is narrow on
purpose: it only fires when the mark is **effectively greyscale**, so there is
no brand colour to lose — black becomes white, a silver gradient becomes a
light one. A dark red or gold logo reads on black and is left exactly as drawn.

It applies to the strip set only. The same marks appear on the white hero cards
and brand cards, where they stay dark. The build prints which files it touched:

```
  lightened 4 greyscale mark(s) for the black strip: 11.png, 2.png, 22.png, 26.png
```

If you would rather a particular mark were not inverted, supply it on a plate —
a logo with a background is never a candidate. The logic is `tools/on-dark.mjs`.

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

## Client videos

The home page has a section for clients speaking on camera, between the brand
cards and "How we work". It is built and styled; it just has no videos yet, so
it shows numbered placeholder slots that say they are waiting.

Add one to `tools/videos.mjs`:

```js
export const videos = [
  { client: 'Manohar & Co',
    poster: 'assets/img/main/manohar-and-co.png',
    href: 'https://www.instagram.com/reel/XXXXXXXXX/' },
];
```

The placeholders disappear as soon as the list has anything in it, and the
section's note changes with them. Tiles are 9:16, because a client filming on a
phone shoots vertical.

`CONTENT-NEEDED.md` lists exactly what is still missing, per client. It is
generated, so it can never disagree with the data.


## Contact details

They live in one place only: the `#act-ask` section of `index.html`. WhatsApp
(9159124541), both call numbers, the email and the Kaveripattinam office all
sit in the `.reach` list, and a test fails if any of them goes missing. The
brochure is the source of truth — if a number changes there, change it here.

The main site, www.grofastdigital.com, is a separate Laravel build that is not
in this repo. This site links to it from the contact block; it carries the
package pricing that this one deliberately leaves out.

## Commands

```bash
npm install            # once, for the image resizer
npm run build          # regenerate everything
npm test               # 47 checks
npm run shots          # render the site to shots/ and look at it
```

`npm run shots` writes PNGs of the page at desktop and phone width. Take a
`name` argument to render a subset: `npm run shots phone`.

It is worth running before you call anything finished. Every fault the tests
could not see was found this way: a headline set in red on red, two hero
buttons pointing at ids that did not exist, a grid item stranded alone on a
row, seven case-study markers stretched into empty capsules. None of those
show up in markup or in a passing test suite.

It drives whatever Chrome is already installed — set `CHROME=/path/to/chrome`
if it cannot find one — and nothing else depends on it, so the build and the
deploy are unaffected if it does not run.

A note if you change it: the page is rendered inside an iframe of the exact
width, not in a window of that width. Chrome will not open a window narrower
than about 485px, so a phone screenshot taken with `--window-size` is really a
crop of a wider layout — which once had me fixing a horizontal overflow the
page never had.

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
- Every `@font-face` resolves, and no font file ships unreferenced.
- The logo strip stays above the light band, and never pauses on hover.
- Strip logos are letterboxed rather than cropped to their box.
- Every contact route from the brochure is on the page, and both phone
  numbers are dialable `tel:` links rather than typed text.
- The services list stays free of prices; packages are quoted per client
  and priced on www.grofastdigital.com.

## Layout

```
index.html          the whole site — hero, logo strip, brands, videos,
                    how we work, services, contact. There are no other pages.
assets/css/app.css  all styling
assets/js/          site.js (motion), app.js (scroll counter), lib/ (pure, tested)
tools/              generators, roster, tests, shots.mjs
shots/              rendered screenshots — generated, not committed
IMAGES/             the folders you edit
```
