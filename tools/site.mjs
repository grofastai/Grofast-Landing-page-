// The one place the public origin is written down.
//
// It appears in the canonical, the Open Graph tags, the @ids in the structured
// data, the sitemap and the Sitemap: line in robots.txt. Those are literals in
// index.html and robots.txt because they are hand-written files; everything
// generated reads it from here, and a test holds the two in agreement.
//
// Moving to proof.grofastdigital.com is a change to this line plus the
// literals — see §6 of docs/seo-keywords.md for the order to do it in.
export const ORIGIN = 'https://testimonials.grofastdigital.com';

/** An absolute URL for a repo-relative path, for structured data. */
export const abs = (path) => ORIGIN + '/' + String(path).replace(/^\/+/, '');
