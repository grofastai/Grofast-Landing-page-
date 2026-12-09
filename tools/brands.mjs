import { logoFor } from './logos.mjs';
import { instagramCount, youtubeCount } from './live.mjs';
import { instagramHandle } from './followers-lib.mjs';

// Single source of truth for the brand list and every brand page.
//
// Order is highest current follower count first (see `ordered` below); the
// order written here does not matter for clients that have a follower figure.
//
// `logo: null` means we hold no logo file for that client yet; the card renders
// a monogram instead of borrowing another brand's mark.
// `youtube: '@Handle'` adds the client's YouTube channel to their card. Only
// add one the client has confirmed is theirs: a name match is not proof.
//
// "Now" follower figures and YouTube subscribers are kept current by
// tools/update-followers.mjs (see tools/live.mjs); what is typed here is the
// fallback until the first successful read. "Before" figures are never
// touched by it.
// `sample: true` means the story text is placeholder and the card carries a
// visible SAMPLE band. Replace `story` and flip the flag — no layout work.
const roster = [
  { slug: 'anuradha-silver-zone', about: "Silver jewellery showroom in Krishnagiri.", name: 'Anuradha Silver Zone', industry: 'Silver jewellery', aliases: ['Anuradha Silver Zone', 'Silver Zone', 'Silverzone'], profile: 'https://www.instagram.com/silverzone_krishnagiri', youtube: '@AnuradhaSilverZone',
    // Current count only: no starting figure was supplied.
    accounts: [
      { handle: 'silverzone_krishnagiri', followers: '614' },
    ] },
  { slug: 'chandra-jewellers', about: "Jewellery shop in Kaveripattinam and Pochampalli.", name: 'Chandra Jewellers', industry: 'Jewellery', aliases: ['Chandra Jewellers'], profile: 'https://www.instagram.com/chandrajewellers_kmn', youtube: '@ChandraJewellers_KMN',
    // Current count only: no starting figure was supplied, so the card lists
    // the account rather than drawing a before-and-after it cannot evidence.
    accounts: [
      { handle: 'chandrajewellers_kmn', followers: '1,294' },
    ] },
  { slug: 'manohar-electricals', about: "Electrical goods retailer.", name: 'Manohar & Co',          industry: 'Electrical retail', aliases: ['Manohar & Co'], profile: 'https://www.instagram.com/manohar_electricals_shop', youtube: '@manoharcoelectricalshop',
    sample: false, counter: true,
    story: 'A local electrical retailer with a dormant profile. Seven scripted videos later the page became the shop’s busiest salesperson — and the walk-ins arrived quoting the reels.',
    metrics: { startFollowers: '1,600', nowFollowers: '92.5K', highestViews: null, totalViews: '2.6M', revenue: '₹5L+' } },
  { slug: 'evan-styles', about: "Salon offering styling and makeover services.",        name: 'Evan Styles & Makeover', industry: 'Salon & makeover',  aliases: ['Evan Styles & Makeover'], profile: 'https://www.instagram.com/evan_styles_makeover',
    metrics: { startFollowers: '15,000', nowFollowers: '17.9K', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'aasife-biriyani', about: "Biriyani restaurant in Krishnagiri.",    name: 'Aasife Biriyani',        industry: 'Restaurant',        aliases: ['Aasife Biriyani', 'aasife'], profile: 'https://www.instagram.com/aasifebiriyanikrishnagiri',
    metrics: { startFollowers: '100', nowFollowers: '7,696', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'netra-eye-care', about: "Eye care clinic and opticals.",     name: 'Sri Netra Eye Care',     industry: 'Eye care & opticals', aliases: ['Sri Netra Eye Care', 'netra eye care'], profile: 'https://www.instagram.com/sri_netra_eyecare_opticals',
    metrics: { startFollowers: '0', nowFollowers: '424', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'tiny-hearts-preschool', about: "Preschool and early years education.", name: 'Tiny Hearts Preschool', industry: 'Early education', aliases: ['Tiny Hearts Preschool', 'tiny hearts'], profile: 'https://www.instagram.com/tiny_hearts_preschool',
    metrics: { startFollowers: '0', nowFollowers: '90', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'pn-construction', about: "Construction and building contractor.",    name: 'PN Construction Builders', industry: 'Construction',    aliases: ['PN Construction Builders', 'pn construction'], profile: 'https://www.instagram.com/pn_construction_builders', youtube: '@pnconstructionbuilders',
    // Two accounts, both the client's. Current counts only — no starting
    // figure was supplied for either, so the card lists them rather than
    // drawing a before-and-after it cannot evidence.
    accounts: [
      { handle: 'pn_construction_builders',   followers: '18.3K' },
      { handle: 'pn_construction_krishnagiri', followers: '5,696' },
    ] },
  { slug: 'skb-silks', about: "Silk sarees and readymade clothing retailer.",          name: 'SKB Silks & Readymades', industry: 'Silks & readymade', aliases: ['SKB Silks & Readymades', 'skb'], profile: 'https://www.instagram.com/skb_silks_readymades', youtube: '@SKBSilksReadymades',
    metrics: { startFollowers: '0', nowFollowers: '8,645', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'adam-details', about: "Car detailing studio in Pochampalli.",       name: 'Adam Details',           industry: 'Car detailing',     aliases: ['Adam Details'], profile: 'https://www.instagram.com/adamdetails_5k_pochampalli',
    metrics: { startFollowers: '0', nowFollowers: '343', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'grandslam-school', about: "Preschool in Krishnagiri.",   name: 'Grandslam School',       industry: 'Education',         aliases: ['Grandslam School', 'grand slam'], profile: 'https://www.instagram.com/grandslam_krishnagiri', youtube: '@GrandSlamSchoolkrishnagiri',
    metrics: { startFollowers: '2,500', nowFollowers: '5,905', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'akashkrish-ktm', about: "KTM motorcycle dealership.",     name: 'Akashkrish KTM',         industry: 'Motorcycle dealer', aliases: ['Akashkrish KTM', 'ktm'], profile: 'https://www.instagram.com/ktm_akashkrish',
    metrics: { startFollowers: '800', nowFollowers: '7,957', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'akashkrish-bajaj', about: "Bajaj two-wheeler dealership in Hosur.",   name: 'Akashkrish Bajaj',       industry: 'Two-wheeler dealer', aliases: ['Akashkrish Bajaj', 'bajaj'], profile: 'https://www.instagram.com/akash_bajajhosur',
    metrics: { startFollowers: '18K', nowFollowers: '22.9K', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'renault-prabha', about: "Renault car dealership.",     name: 'Renault Prabha Cars',    industry: 'Car dealer',        aliases: ['Renault Prabha Cars'], profile: 'https://www.instagram.com/renault_akashkrish',
    metrics: { startFollowers: '150', nowFollowers: '6,866', highestViews: null, totalViews: null, revenue: null } },
  { slug: 'akashkrish-toyota', about: "Toyota car dealership in Hosur.",  name: 'Akashkrish Toyota Hosur', industry: 'Car dealer',       aliases: ['Akashkrish Toyota Hosur', 'toyota'], profile: 'https://www.instagram.com/akashkrish_toyotahosur',
    metrics: { startFollowers: '1,530', nowFollowers: '26.2K', highestViews: null, totalViews: null, revenue: null } },
  // Logos present in IMAGES/MAIN BRANDS with no client of their own. Named so a
  // dealer is never captioned as the bare manufacturer.
  { slug: 'tvs-chinnasammy',  name: 'TVS Chinnasammy',     industry: 'Two-wheeler dealer',          about: "Two-wheeler dealership.",          aliases: ['TVS Chinnasammy'], profile: null },
  { slug: 'bgauss-dealer',    name: 'BGauss Dealership',   industry: 'Electric two-wheeler dealer', about: "Electric two-wheeler dealership.", aliases: ['BGauss'], profile: null },
  { slug: 'mahindra-dealer',  name: 'Mahindra Dealership', industry: 'Automotive dealer',           about: "Mahindra vehicle dealership.",     aliases: ['Mahendra','Mahindra'], profile: null },
  { slug: 'swegass',          name: 'Swegass',             industry: 'Makeup & beauty',             about: "Makeup and beauty parlour.",                    aliases: ['Swegass'], profile: null },
  { slug: 'mugil-foundation', name: 'Mugil Foundation',    industry: 'Foundation',                  about: "Charitable foundation.",           aliases: ['Mugil Foundation'], profile: null },
];

// Held over from before the named-folder convention existed.
const LEGACY = { 'skb-silks': 'assets/img/client-kb-brand.png' };

/** Initials used when we hold no logo file for a client. */
function monogram(name) {
  return name.replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean)
    .slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

/** Current follower count as a number, for ordering. "66.8K" -> 66800; no figure -> -1. */
function followersNow(b) {
  const parse = (s) => {
    const m = String(s ?? '').replace(/,/g, '').match(/^([\d.]+)\s*([KM])?$/i);
    if (!m) return -1;
    return Number(m[1]) * ({ K: 1e3, M: 1e6 }[(m[2] || '').toUpperCase()] || 1);
  };
  if (b.accounts) return b.accounts.reduce((sum, a) => sum + Math.max(parse(a.followers), 0), 0);
  return parse(b.metrics?.nowFollowers);
}

// Live counts replace the typed "now" figures wherever the updater has a
// reading. The starting figure is history and stays as entered.
const withLive = (b) => ({
  ...b,
  ...(b.metrics && {
    metrics: { ...b.metrics, nowFollowers: instagramCount(instagramHandle(b.profile)) || b.metrics.nowFollowers },
  }),
  ...(b.accounts && {
    accounts: b.accounts.map((a) => ({ ...a, followers: instagramCount(a.handle) || a.followers })),
  }),
  youtubeSubscribers: b.youtube ? youtubeCount(b.youtube) : null,
});

// Highest current followers first. Clients with no figure keep their listed
// order at the end (Array.sort is stable).
const ordered = roster.map(withLive).sort((a, b) => followersNow(b) - followersNow(a));

export const brands = ordered.map((b) => ({
  sample: true,
  counter: false,
  about: '',
  story: null,   // what we did for them — only the client can supply this
  metrics: { startFollowers: null, nowFollowers: null, highestViews: null, totalViews: null, revenue: null },
  ...b,
  logo: logoFor(...(b.aliases || [b.name])) || LEGACY[b.slug] || null,
  personalBranding: Boolean(b.profile),
  monogram: monogram(b.name),
})).map((b) => ({
  ...b,
  figures: [
    ['Followers at start', b.metrics.startFollowers],
    ['Followers now', b.metrics.nowFollowers],
    ['Highest views', b.metrics.highestViews],
    // Kept distinct from "highest": 2.6M is Manohar's total across seven videos,
    // and calling a total a peak would overstate it.
    ['Total views', b.metrics.totalViews],
    ['Revenue generated', b.metrics.revenue],
  ].map(([label, value]) => [label, value ?? '—']),
}));
