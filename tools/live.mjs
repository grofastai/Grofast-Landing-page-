// The live follower counts, as last read by tools/update-followers.mjs.
//
// tools/followers.json is written by that script and nothing else; do not edit
// it by hand. The hand-entered figures in brands.mjs and channels.mjs stay as
// the fallback: an account the updater has never read successfully still shows
// what was typed in, and the "Before" figure is never touched by it at all.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const FOLLOWERS_FILE = fileURLToPath(new URL('./followers.json', import.meta.url));

export function readLive() {
  const empty = { updatedAt: null, instagram: {}, youtube: {} };
  if (!existsSync(FOLLOWERS_FILE)) return empty;
  const data = JSON.parse(readFileSync(FOLLOWERS_FILE, 'utf8'));
  return { ...empty, ...data };
}

const live = readLive();

/** Live Instagram count for a handle, or null if it has never been read. */
export const instagramCount = (handle) =>
  (handle && live.instagram[String(handle).toLowerCase()]?.count) || null;

/** Live YouTube subscriber count for an @handle, or null. */
export const youtubeCount = (handle) =>
  (handle && live.youtube[String(handle).toLowerCase()]?.count) || null;
