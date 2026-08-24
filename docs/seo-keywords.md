# Keyword, geo and GEO research — landing page

Derived from the landing page as it stands (`index.html`), the roster in
`tools/brands.mjs`, and the service list in the `act-services` section.
Everything here is either implemented on the page or listed as a next step —
nothing is aspirational filler.

---

## 0. The one structural problem, first

The page is served from `grofasttestimonials.vercel.app` and its canonical
points there. The brand's real site is `www.grofastdigital.com`.

That split costs more than any keyword choice on this page:

- A `.vercel.app` subdomain inherits no authority from the main domain.
- Two properties compete for "Grofast Digital" brand queries.
- Answer engines resolve entities by domain. Proof living on a different
  domain from the brand is far less likely to be attributed to the brand.

**Recommended:** serve this page at `proof.grofastdigital.com` (or
`grofastdigital.com/results/`) and point the canonical there. Everything below
holds either way — only the domain moves. Until that happens, this page's
realistic job is **brand + proof queries**, not head service terms.

---

## 1. Keyword clusters

Ordered by what this business can actually win, not by search volume.

### Cluster A — service x geo (primary commercial intent)

The money terms. Competition here is other local agencies, not national ones.

| Keyword | Intent | Why it fits |
|---|---|---|
| digital marketing agency in Krishnagiri | commercial | HQ district; direct competitors already rank |
| social media marketing agency Krishnagiri | commercial | core service, exact match |
| digital marketing company Hosur | commercial | biggest commercial town in the district |
| social media marketing Hosur | commercial | several existing clients are Hosur dealerships |
| Meta ads agency Tamil Nadu | commercial | named service, `act-services` 01 |
| Facebook ads agency Hosur / Krishnagiri | commercial | named service |
| Google Ads agency Krishnagiri | commercial | named service |
| Instagram marketing agency Tamil Nadu | commercial | the actual product |
| personal branding agency Tamil Nadu | commercial | the page's stated specialism |
| lead generation agency Hosur | commercial | named service |
| Google My Business optimisation Krishnagiri | commercial | named service, low competition |
| reels shoot service Krishnagiri | commercial | named service, very low competition |

### Cluster B — vertical x service (long tail, highest win rate)

This is where the page has something no competitor has: **19 named clients
across 12 verticals, with logos and live Instagram links**. Each keyword below
maps to a client already on the page, so the proof is already written.

| Keyword | Client proof on page |
|---|---|
| social media marketing for car dealerships India | Renault Prabha Cars, Akashkrish Toyota Hosur |
| Instagram marketing for two-wheeler showroom | Akashkrish Bajaj, Akashkrish KTM, TVS Chinnasammy |
| digital marketing for EV / electric scooter dealers | BGauss Dealership |
| social media marketing for restaurants Tamil Nadu | Aasife Biriyani, Crave House |
| digital marketing for silk saree shops | SKB Silks & Readymades |
| social media marketing for preschools and admissions | Tiny Hearts Preschool, Grandslam School |
| digital marketing for builders and construction companies | PN Construction Builders |
| social media marketing for eye hospitals and clinics | Sri Netra Eye Care |
| salon and beauty parlour social media marketing | Evan Styles & Makeover, Swegass |
| car detailing studio marketing | Adam Details |
| electrical shop social media marketing | Manohar & Co (the only client with published figures) |

These are the pages worth building next — one per vertical, each anchored on
its named client. Low volume individually, near-zero competition, and every one
converts because the visitor sees their own trade on the page.

### Cluster C — Tamil and transliterated queries

Real behaviour in this market, and almost unserved by competitors:

- `digital marketing agency Tamil` / `Tamil digital marketing company`
- `Tamil ad film making Krishnagiri`
- `Tamil voiceover for advertisement` — Grofast offers professional RJ voiceover
  in Tamil and English, male and female. That is a **distinct, specific,
  low-competition service** currently buried as one line item in `act-services`.
- `vilambaram shoot Krishnagiri`, Tamil-script variants of "social media marketing"

Recommendation: give the Tamil RJ voiceover its own heading. It is the most
differentiated line on the page and it is set in 14px body text.

### Cluster D — brand and proof intent (what this page ranks for today)

- `Grofast Digital`
- `Grofast Digital reviews` / `Grofast Digital genuine`
- `Grofast Digital Krishnagiri` / `Grofast Digital Kaveripattinam`
- `Grofast Digital client results` / `case studies`
- `<client name> Instagram growth` — e.g. `Manohar Electricals Instagram`

This cluster is the page's real job: someone has been pitched, and they are
checking. The 19 logos, the live profile links and the "look for yourself"
framing are exactly right for it — the page just needs to be findable and
machine-readable, which is what the structured data below does.

### Cluster E — informational (feeds AI answers and top-of-funnel)

- `how much does social media marketing cost in Tamil Nadu`
- `best digital marketing agency in Krishnagiri`
- `do Instagram reels bring customers to a local shop`
- `how to grow a local shop Instagram page`
- `how to get more walk-ins with social media`

These are answered in the new FAQ section, phrased so a model can lift a
complete answer in one sentence.

---

## 2. Geo research

### Tier 1 — home turf (own these outright)

Krishnagiri district. Short travel, existing client density, weak competition.

Kaveripattinam (HQ) · Krishnagiri · Hosur · Pochampalli · Bargur · Uthangarai ·
Mathigiri · Shoolagiri · Rayakottai · Thally · Kelamangalam · Denkanikottai ·
Singarapettai

Hosur is the district's commercial and industrial centre and holds the
automobile dealership cluster — already the largest vertical on the roster.
Pochampalli and Krishnagiri town each have a named client.

### Tier 2 — adjacent districts (realistic drive, worth targeting)

Dharmapuri · Salem · Harur · Palacode · Pennagaram · Tirupattur ·
Vaniyambadi · Ambur · Vellore

Salem is the largest secondary market within reach and has an established
agency scene — competitive, but the vertical proof in Cluster B is the wedge.

### Tier 3 — metro, remote-serviceable

**Bengaluru** · Chennai · Coimbatore · Erode · Tiruchirappalli · Madurai

Bengaluru is the standout, and it is currently invisible on the page. Hosur sits
on the Karnataka border roughly 40 km from Bengaluru — closer to it than to most
of Tamil Nadu. Search volume there is an order of magnitude above the whole home
district, and "digital marketing agency near Hosur / Bengaluru border" is a real,
servable position. Worth a dedicated page rather than a keyword stuffed into
this one.

### Local-SEO work that outranks anything on-page

For a business like this, off-page local signals move the needle harder than
copy. In priority order:

1. **Google Business Profile** for Kaveripattinam — category "Internet marketing
   service", service areas set to Tier 1 + Tier 2, weekly posts, photos from
   shoots, and a steady flow of reviews. Highest-ROI action available.
2. **NAP consistency** — the exact same name, address and phone on the site,
   GBP, Instagram, Facebook, IndiaMART, Justdial and Sulekha. Any variation
   splits the entity.
3. **Directory listings** — Justdial, Sulekha, IndiaMART. These already rank for
   the Cluster A terms, and answer engines cite them heavily.
4. **Client cross-links** — 19 clients with live accounts. A credit link from
   each client's own website is a locally relevant backlink.

---

## 3. GEO — generative engine optimisation

Optimising for ChatGPT, Claude, Perplexity, Gemini and Google AI Overviews.
Different mechanics from classic SEO: a model needs to (a) reach the page,
(b) resolve the business as an entity, and (c) find a liftable answer.

### (a) Reachable

`robots.txt` now explicitly allows the AI crawlers rather than leaving it to
default: `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`,
`Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`,
`Google-Extended`, `Applebot-Extended`, `Amazonbot`, `Bingbot`,
`meta-externalagent`. Plus a generated `sitemap.xml`.

### (b) Resolvable as an entity

The JSON-LD on the page declares one `ProfessionalService` with:

- exact name, postal address, geo coordinates, both phones, email
- `areaServed` — every Tier 1 and Tier 2 town, named individually
- `hasOfferCatalog` — the services from `act-services`, as named offers
- `sameAs` — the main site and the four owned channels
- `knowsAbout` — the vertical list from Cluster B

Plus `WebSite` and `FAQPage` nodes in the same graph.

### (c) Liftable answers

Models quote short, self-contained, factual sentences. Each FAQ answer is
written to stand alone with the entity named inside it — "Grofast Digital is a
social media marketing agency based in Kaveripattinam…" rather than "We are an
agency…". A pronoun-led sentence is uncitable the moment it leaves the page.

The same rule applies to the proof: **`Manohar & Co — 1,000 to 27,000+
followers, 2.6M views, ₹5L+` is the most quotable fact on this entire site**,
and it is the only client with figures filled in. Eighteen brands in
`CONTENT-NEEDED.md` are still empty. Every one filled in is another citable
datapoint, and that backlog is worth more to GEO than any further on-page tuning.

### Where the citations actually come from

Answer engines rarely cite a small agency's own site directly. They cite
directories, aggregators and roundups. So the Justdial / Sulekha / IndiaMART
listings, agency roundup posts, and a Google Business Profile with reviews are
what get Grofast named when someone asks an AI "best social media agency in
Krishnagiri". On-page GEO makes the answer correct once found; the off-page work
is what gets it found.

---

## 4. What was implemented on the page

- Title, meta description and Open Graph rewritten around service x geo.
- `keywords` meta carrying the Cluster A and B head terms.
- `geo.region`, `geo.placename`, `geo.position`, `ICBM` meta.
- `og:locale` (`en_IN`), and the missing `twitter:title` / `twitter:description`.
- JSON-LD graph: `ProfessionalService` + `WebSite` + `FAQPage`.
- A visible **service area** block naming Tier 1 and Tier 2 towns in body copy —
  structured data alone does not rank, the towns have to appear as text.
- A visible **FAQ** section covering Cluster E, written for liftability.
- `robots.txt` with AI-crawler allows, and `sitemap.xml`.
- `tools/seo.test.mjs`, so none of it silently rots.

## 5. Next, in order of return

1. Move the site to `proof.grofastdigital.com`. Nothing else compounds until
   this is done.
2. Fill in `CONTENT-NEEDED.md` — 18 brands with no figures. Numbers are the
   citable unit.
3. Create and work a Google Business Profile for Kaveripattinam.
4. Build the Cluster B vertical pages, starting with automobile dealerships —
   six clients, one page, near-zero competition.
5. Give the Tamil RJ voiceover service its own section or page.
6. A Bengaluru / Hosur-border page.
