// Pure helpers for the live follower counts: reading what Instagram and YouTube
// print, and deciding whether a fresh reading is believable. No browser, no
// file system — tools/followers.test.mjs covers all of it.

/** "92.5K" -> 92500, "3,382" -> 3382, "1.2M" -> 1200000. Unparseable -> null. */
export function toNumber(s) {
  const m = String(s ?? '').trim().replace(/,/g, '').match(/^([\d.]+)\s*([KMB])?$/i);
  if (!m) return null;
  const n = Number(m[1]) * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1);
  return Number.isFinite(n) ? n : null;
}

/**
 * Instagram's og:description reads
 *   "3,382 Followers, 260 Following, 30 Posts - See Instagram photos ..."
 * The count is kept exactly as Instagram prints it ("76K", "3,382"), which is
 * the style the cards already use.
 */
export function parseInstagram(description) {
  const m = String(description ?? '').match(/^\s*([\d.,]+\s*[KMB]?)\s+Followers?\b/i);
  return m ? m[1].replace(/\s+/g, '') : null;
}

/** YouTube prints "46.5K subscribers", "549 subscribers" or "1 subscriber". */
export function parseYoutube(text) {
  const m = String(text ?? '').match(/([\d.,]+\s*[KMB]?)\s+subscribers?\b/i);
  return m ? m[1].replace(/\s+/g, '') : null;
}

/**
 * The channel's own count from the HTML of its page. The page also carries
 * the counts of recommended channels — often first — so the count is only
 * taken where it directly follows this channel's @handle:
 *   "@KuttyKarthiVlogs⁩ • ⁨46.5K subscribers"
 * YouTube wraps the parts in invisible direction marks, so up to 12 non-digit
 * characters are allowed between the handle and the number. The spoken form
 * ("46.5 thousand subscribers") does not match, which is what we want.
 */
export function parseYoutubeChannel(html, handle) {
  const h = String(handle).replace(/^@/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('@' + h + '[^"\\d]{0,12}([\\d.,]+\\s*[KMB]?)\\s+subscribers?\\b', 'i');
  // YouTube serves more than one header layout for the same channel, and a
  // smaller channel often prints no handle line at all. Its own header then
  // carries the count in one of these two forms:
  //   {"metadataParts":[{"text":{"content":"11 subscribers"}
  //   "accessibilityLabel":"11 subscribers, 7 videos"
  // Recommended channels use neither: theirs sit in a "subtitle" beside their
  // own handle, and never alongside a video count.
  const headers = [
    /\{"metadataParts":\[\{"text":\{"content":"([\d.,]+\s*[KMB]?)\s+subscribers?"/i,
    /"accessibilityLabel":"([\d.,]+\s*[KMB]?)\s+subscribers?,\s*[\d.,]+\s*[KMB]?\s+videos?"/i,
  ];
  const text = String(html ?? '');
  const m = [re, ...headers].map((r) => text.match(r)).find(Boolean);
  return m ? m[1].replace(/\s+/g, '') : null;
}

/**
 * A reading that collapses against the last good one is far more likely to be
 * a login wall, a rate limit or a half-loaded page than a real loss of most of
 * an audience. Such a reading is refused and the previous figure is kept; the
 * run reports it so a real drop can still be entered by hand.
 */
export const MAX_DROP = 0.3;
export function believable(previous, next) {
  const was = toNumber(previous);
  const now = toNumber(next);
  if (now === null) return false;
  if (was === null || was === 0) return true;
  return now >= was * (1 - MAX_DROP);
}

/**
 * An exact follower count in the style Instagram itself prints it, so a figure
 * read through the API looks the same as one read off the page:
 * 5932 -> "5,932", 94213 -> "94.2K", 76000 -> "76K", 1234567 -> "1.2M".
 * Rounded down, never up: the site should not claim an audience not yet there.
 */
export function formatInstagram(n) {
  if (!Number.isFinite(n) || n < 0) return null;
  const short = (v, unit) => (Math.floor(v * 10) / 10).toFixed(1).replace(/\.0$/, '') + unit;
  if (n < 10000) return Math.floor(n).toLocaleString('en-US');
  if (n < 1e6) return short(n / 1e3, 'K');
  return short(n / 1e6, 'M');
}

/**
 * A subscriber count in YouTube's own style: three significant figures.
 * 549 -> "549", 3880 -> "3.88K", 46500 -> "46.5K", 120000 -> "120K".
 * The API already rounds public counts to three figures, so this only
 * chooses the unit.
 */
export function formatYoutube(n) {
  if (!Number.isFinite(n) || n < 0) return null;
  if (n < 1000) return String(Math.floor(n));
  if (n < 999500) return String(Number((n / 1e3).toPrecision(3))) + 'K';
  return String(Number((n / 1e6).toPrecision(3))) + 'M';
}

/** The Instagram handle in a profile URL, lower-cased; null for anything else. */
export function instagramHandle(url) {
  const m = String(url ?? '').match(/instagram\.com\/([A-Za-z0-9_.]+)/i);
  return m ? m[1].toLowerCase() : null;
}
