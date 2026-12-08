# Grofast proof site

Static HTML/CSS/JS. No framework. Everything on the page is generated from two
places: the image folders, and one roster file.

Live: https://testimonials.grofastdigital.com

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

Five clients speaking on camera, between the brand cards and "How we work".
They are self-hosted and play in place — no Instagram embed, so nothing is
handed to another platform when the page loads, and nothing breaks the day a
reel is deleted.

### Adding one

1. Drop the edit master into `VIDEOS/Edited videos/`.
2. Add a line to `tools/videos.mjs`:

```js
{ source: 'Tvs Chinnasamy 1.mp4', slug: 'tvs-chinnasammy',
  client: 'TVS Chinnasammy', posterAt: 12 },
```

3. `npm run videos` — transcodes it and grabs the poster.
4. `npm run build` — writes the section.

`posterAt` is the second to take the still from, and it is per-video on
purpose. These open on an animated title card, several cut to a screen
recording of an Instagram grid partway through, and one fades to black at the
end, so any fixed fraction of the duration picks a frame with no client in it
for someone. Look at `assets/img/video/<slug>.jpg` after a run and nudge the
number if it caught a blink or a caption mid-wipe. Changing it and re-running
regenerates just the poster, not the video.

### Why these files are committed when the images are not

Everything else generated here is gitignored and rebuilt by Vercel from
`IMAGES/`. Video cannot work that way: the masters are ~605MB, GitHub refuses
any file over 100MB, and there is no ffmpeg on the Vercel build image. So the
masters stay on your machine (`VIDEOS/` is gitignored) and the small web files
— `assets/video/*.mp4` and `assets/img/video/*.jpg`, about 25MB in total —
are committed instead.

`npm run videos` skips anything already newer than its master, so re-running
it costs nothing.

### What the section does on its own

Tiles are 9:16, because a client filming on a phone shoots vertical. The column
count is chosen at build time so no tile is left alone on the last row — five
videos render five-up rather than four-and-one. On a phone it drops to two
columns, and a final odd tile takes the full width at 4:5 so it reads as the
closing testimonial instead of a gap.

Nothing preloads. Only the poster JPGs load with the page; a video is fetched
when someone presses play.

While `videos` is empty the section shows numbered placeholder slots that say
they are waiting, and a test stops a placeholder ever carrying a client name or
a quotation mark.

`CONTENT-NEEDED.md` lists exactly what is still missing, per client. It is
generated, so it can never disagree with the data.


## Follower counts update themselves

The "Now" figure on every client card, the PN Construction account rows, the
YouTube badges and the YouTube chips under our own channels are kept current by
`tools/update-followers.mjs`. The readings go to `tools/followers.json`; never
edit that file by hand. The FAQ's Manohar sentence follows the live figure too.

It runs in two places:

| Where | When | How it reads |
|---|---|---|
| GitHub Actions (`.github/workflows/followers.yml`) | 10:00 and 18:00 IST, PC on or off | Instagram Graph API + YouTube Data API |
| This PC (Windows task) | 11:00 and 19:00, or when the PC is next on | the same APIs if `.env` has the keys, then Chrome via Playwright for anything left |

Instagram blocks a browser on a cloud server, so the cloud run reads through
the official APIs only. The API can only read Business or Creator accounts;
a client on a personal account is filled in by the PC's run.

**One-time setup of the API keys: [docs/cloud-followers-setup.md](docs/cloud-followers-setup.md).**

```bash
npm run followers               # read counts, rebuild, test; nothing published
npm run followers -- --push     # ...then commit and push, so Vercel redeploys
```

```powershell
powershell -ExecutionPolicy Bypass -File tools\schedule-followers.ps1          # PC task (11:00 and 19:00)
powershell -ExecutionPolicy Bypass -File tools\schedule-followers.ps1 -Remove  # stop it
```

What it never does:

- change a **Before** figure. Those are history and stay as typed in `brands.mjs`.
- accept a reading more than 30% below the last good one. That is nearly always
  a login wall or a half-loaded page; the old figure stays and the log says so.
- publish when the tests fail.

If the browser is stopped part-way, the counts read before that are still
saved and published. Every PC run is logged to `logs/update-followers.log`;
cloud runs are under the repository's **Actions** tab.

**Adding a YouTube channel:** give the client `youtube: '@Handle'` in
`tools/brands.mjs` (or the channel in `tools/channels.mjs`). Only add a channel
the client has confirmed is theirs; a matching name is not proof. The row
appears after the next run has read its count.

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
npm test               # 81 checks
npm run followers      # refresh follower counts from Instagram and YouTube
npm run shots          # render the site to shots/ and look at it
npm run videos         # transcode VIDEOS/ masters into web files (needs ffmpeg)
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

## Search, and being quotable by an AI

The keyword, local and answer-engine research behind the current wording is in
[docs/seo-keywords.md](docs/seo-keywords.md), along with what is still worth
doing. Three things on the page come from it and should not be edited casually:

- The **JSON-LD block in the head** of `index.html` is one graph describing the
  business, the site and the FAQ. Its address, phones and email have to match
  the `.reach` list character for character — a mismatch reads as two separate
  businesses and costs the local ranking the block exists to earn.
- The **service area** and **FAQ** sections carry the towns and the answers as
  visible text. Structured data describing something a visitor cannot read is a
  penalty, not a ranking, so the FAQ wording and the `FAQPage` wording are
  checked against each other by a test.
- `robots.txt` names the answer-engine crawlers explicitly, and `sitemap.xml`
  is generated by `tools/build-sitemap.mjs` as part of the build.

### The domain

The site lives on `testimonials.grofastdigital.com`, a subdomain of the brand's
own site, so the proof and the brand sit on one domain. Every URL in the repo —
canonical, Open Graph, the `@id`s in the structured data, the sitemap — names
that host, and a test holds them all on it. `ORIGIN` in `tools/site.mjs` is the
one place the generated files read it from.

It is served by the Vercel project `grofast-testimonials` (team `grofast-ai`).
DNS is at Hostinger: a `CNAME` on `testimonials` plus the `_vercel` TXT
verification record. The project's own `grofast-testimonials.vercel.app`
address serves the same page directly and is the fallback if the custom domain
ever stops answering. It does not redirect on purpose, and the canonical URL
tells search engines the custom domain is the real one.

The site used to be on `grofasttestimonials.vercel.app`, which belonged to an
earlier Vercel team and no longer serves. Do not point links, listings or the
Google Business Profile at it. §6 of
[docs/seo-keywords.md](docs/seo-keywords.md) records how the move was planned.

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
- No page quotes a price; packages are quoted per client and priced on
  www.grofastdigital.com.
- The offer catalog in the structured data stays populated and well-formed.
  Nothing on the page would show it rotting — the services section it used to
  mirror was removed, so the markup is now the only statement of the range.
- Every client video listed has its .mp4 and poster actually on disk.
- No client video is left stranded alone on the last row of the grid.
- A hosted video plays in place, carries controls and an accessible name, and
  never preloads megabytes on page load.
- Every hosted video is described to search as a VideoObject, with a thumbnail
  and a content URL that actually exist.
- No VideoObject summarises what a client said. The testimonials are in Tamil
  and untranscribed, and a schema description gets quoted back as though the
  client said it.
- Every video is in sitemap.xml too, with a title and duration matching the
  on-page markup exactly.
- sitemap.xml is well-formed XML. One client is called "Nisha & Bala", and a
  raw ampersand gets the whole sitemap rejected, not just that entry.
- Every town named in the structured data is also on the page as readable text.
- Every FAQ answer in the markup is visible on the page, word for word.
- No FAQ answer opens with a pronoun — quoted away from the page, "we" names
  nobody, and being quoted is the point.
- The office coordinates in the meta tags and in the structured data agree.
- The canonical URL is the one the sitemap lists.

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
