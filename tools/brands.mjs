// Single source of truth for the brand list and every brand page.
// `sample: true` means the story and figures are placeholder text, shown behind a
// visible SAMPLE band. Replace the fields and flip `sample` to false — no layout work.
export const brands = [
  {
    slug: 'manohar-electricals',
    name: 'Manohar & Co Electricals',
    industry: 'Electrical retail',
    logo: 'client-manohar-electricals.png',
    sample: false,
    story: 'A local electrical retailer with a dormant profile. Seven scripted videos later the page became the shop’s busiest salesperson — and the walk-ins arrived quoting the reels.',
    figures: [
      ['Followers', '1,000 → 27,000'],
      ['Views', '2.6M'],
      ['Videos', '7'],
      ['Business generated', '₹5L+'],
    ],
    profile: null,
    counter: true,
  },
  { slug: 'mahalakshmi-sarees',     name: 'Mahalakshmi Sarees',        industry: 'Sarees & ready-made', logo: 'client-mahalakshmi-sarees.png' },
  { slug: 'adam-details',           name: 'Adam Details',              industry: 'Car detailing',       logo: 'client-adam-details.png' },
  { slug: 'pn-construction',        name: 'PN Construction Builders',  industry: 'Construction',        logo: 'client-pn-construction.png' },
  { slug: 'tiny-hearts-preschool',  name: 'Tiny Hearts Preschool',     industry: 'Early education',     logo: 'client-tiny-hearts-preschool.png' },
  { slug: 'sg-bridal',              name: 'SG',                        industry: 'Bridal & beauty',     logo: '65067c77-246e-4498-b2f7-f744791b0535.webp' },
  { slug: 'tvs-chinnasamy',         name: 'TVS Chinnasamy Enterprises', industry: 'Two-wheeler dealer', logo: '48d001d8-6a26-4895-96aa-9a5940eaaf84.webp' },
  { slug: 'kb',                     name: 'KB',                        industry: 'Retail',              logo: 'client-kb-brand.png' },
  { slug: 'bgauss-dealer',          name: 'BGauss dealership',         industry: 'Electric two-wheeler dealer', logo: 'client-bgauss-dealer.png' },
  { slug: 'sree-herbal-care',       name: 'Sree Herbal Care',          industry: 'Herbal & wellness',   logo: 'client-sree-herbal-care.png' },
  { slug: 'high-five-festival',     name: 'High Five Festival',        industry: 'Events',              logo: 'client-high-five-festival.png' },
  { slug: 'sg-swegass',             name: 'SG Swegass',                industry: 'Retail',              logo: 'client-sg-swegass.png' },
  { slug: 'ktm-dealer',             name: 'KTM dealership',            industry: 'Motorcycle dealer',   logo: 'client-ktm-dealer.png' },
  { slug: 'mahindra-dealer',        name: 'Mahindra dealership',       industry: 'Automotive dealer',   logo: 'client-mahindra-dealer.png' },
].map((b) => b.sample === false ? b : ({
  sample: true,
  story: 'Sample text. This brand’s real story has not been supplied yet — what the profile looked like before, what was shot, and what changed as a result.',
  figures: [['Followers', '—'], ['Views', '—'], ['Videos', '—'], ['Business generated', '—']],
  profile: null,
  counter: false,
  ...b,
}));
