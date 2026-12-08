// Reads follower counts through the official APIs, so the update can run on a
// cloud server (GitHub Actions) where Instagram would block a browser.
//
// Instagram: the Graph API's Business Discovery. Our own professional account
// (grofast_digital) looks up another account by username. It can only read
// Business or Creator accounts; a personal account is left to the PC's
// browser run. Needs IG_USER_ID and IG_ACCESS_TOKEN.
//
// YouTube: the Data API, channels.list by @handle. Needs YT_API_KEY.
//
// The keys live in GitHub's repository secrets for the cloud run, and in a
// .env file (gitignored) for the PC. docs/cloud-followers-setup.md explains
// how to create them.
import { formatInstagram, formatYoutube } from './followers-lib.mjs';

const GRAPH_VERSION = process.env.IG_GRAPH_VERSION || 'v23.0';

export const instagramApiReady = () => Boolean(process.env.IG_USER_ID && process.env.IG_ACCESS_TOKEN);
export const youtubeApiReady = () => Boolean(process.env.YT_API_KEY);

/** An API failure the run should treat differently from a plain miss. */
export class ApiError extends Error {
  constructor(message, kind) { super(message); this.kind = kind; }
}

/**
 * Pure: turns a Graph API response into a count, or throws an ApiError whose
 * kind says what to do next — 'auth' (fix the token), 'not-business' (leave it
 * to the browser), or 'other'.
 */
export function instagramFromGraph(json, handle) {
  const err = json?.error;
  if (err) {
    if (err.code === 190) throw new ApiError('Instagram token expired or invalid: ' + err.message, 'auth');
    if (err.code === 110 || err.error_subcode === 2207013) {
      throw new ApiError(handle + ' is not a Business or Creator account (or does not exist); the API cannot read it', 'not-business');
    }
    throw new ApiError('Instagram API: ' + err.message, 'other');
  }
  const n = json?.business_discovery?.followers_count;
  if (!Number.isFinite(n)) throw new ApiError('Instagram API returned no follower count for ' + handle, 'other');
  return formatInstagram(n);
}

export async function instagramViaApi(handle) {
  const url = 'https://graph.facebook.com/' + GRAPH_VERSION + '/' + encodeURIComponent(process.env.IG_USER_ID)
    + '?fields=' + encodeURIComponent('business_discovery.username(' + handle + '){followers_count}')
    + '&access_token=' + encodeURIComponent(process.env.IG_ACCESS_TOKEN);
  const res = await fetch(url);
  return instagramFromGraph(await res.json(), handle);
}

/** Pure: a YouTube channels.list response to a count. */
export function youtubeFromApi(json, handle) {
  if (json?.error) {
    const auth = json.error.code === 400 || json.error.code === 403;
    throw new ApiError('YouTube API: ' + json.error.message, auth ? 'auth' : 'other');
  }
  const stats = json?.items?.[0]?.statistics;
  if (!stats) throw new ApiError('YouTube has no channel ' + handle, 'other');
  if (stats.hiddenSubscriberCount) throw new ApiError(handle + ' hides its subscriber count', 'other');
  return formatYoutube(Number(stats.subscriberCount));
}

export async function youtubeViaApi(handle) {
  const url = 'https://www.googleapis.com/youtube/v3/channels?part=statistics'
    + '&forHandle=' + encodeURIComponent(handle)
    + '&key=' + encodeURIComponent(process.env.YT_API_KEY);
  const res = await fetch(url);
  return youtubeFromApi(await res.json(), handle);
}
