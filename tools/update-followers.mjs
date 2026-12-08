// Reads every follower count the site shows, straight from Instagram and
// YouTube, and writes them to tools/followers.json.
//
//   npm run followers           read the counts, rebuild the page, run the tests
//   npm run followers -- --push   ...and commit and push, which redeploys Vercel
//
// It drives the Chrome already installed on this machine through Playwright
// (playwright-core, so no browser download). Run it from this PC rather than
// from a cloud runner: Instagram serves a login wall to data-centre addresses,
// but answers a home connection with the public count.
//
// What it will not do:
// - change a "Before" figure. Those are history, entered by hand.
// - accept a reading that has collapsed by more than 30% since the last good
//   one (followers-lib.mjs, MAX_DROP). That is almost always a login wall or a
//   half-loaded page. The old figure stays and the run says so.
// - push when the tests fail. The page is left as it was on GitHub.
import { writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { brands } from './brands.mjs';
import { channels } from './channels.mjs';
import { readLive, FOLLOWERS_FILE } from './live.mjs';
import { parseInstagram, parseYoutube, parseYoutubeChannel, believable, instagramHandle } from './followers-lib.mjs';

const PUSH = process.argv.includes('--push');
const today = new Date().toISOString();

mkdirSync('logs', { recursive: true });
const LOG = 'logs/update-followers.log';
const log = (line) => {
  console.log(line);
  appendFileSync(LOG, '[' + new Date().toISOString() + '] ' + line + '\n');
};

// Every account the page shows a number for.
const igHandles = new Set();
const ytHandles = new Set();
for (const b of brands) {
  const h = instagramHandle(b.profile);
  if (h && !b.accounts) igHandles.add(h);
  for (const a of b.accounts || []) igHandles.add(a.handle.toLowerCase());
  if (b.youtube) ytHandles.add(b.youtube);
}
for (const c of channels) if (c.youtube) ytHandles.add(c.youtube);

const previous = readLive();
const next = { updatedAt: previous.updatedAt, instagram: { ...previous.instagram }, youtube: { ...previous.youtube } };
const problems = [];
let changed = 0;

const record = (platform, handle, count) => {
  const key = handle.toLowerCase();
  const was = previous[platform][key]?.count ?? null;
  if (!count) {
    problems.push(platform + ' ' + handle + ': no count on the page (login wall or layout change); kept ' + (was ?? 'nothing'));
    return;
  }
  if (!believable(was, count)) {
    problems.push(platform + ' ' + handle + ': read ' + count + ' but last good was ' + was + '; refused as a likely bad read');
    return;
  }
  if (count !== was) {
    changed++;
    log('  ' + platform + ' ' + handle + ': ' + (was ?? '—') + ' → ' + count);
  }
  next[platform][key] = { count, checkedAt: today };
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ locale: 'en-US' })).newPage();

  // Each account gets a second try: a slow load or a one-off interstitial is
  // common. One that still fails is reported and skipped; the old count stays.
  const read = async (platform, handle, fn) => {
    let error = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const count = await fn();
        if (count) return record(platform, handle, count);
        error = null;
      } catch (e) {
        error = e.message.split('\n')[0];
      }
      await page.waitForTimeout(4000);
    }
    if (error) problems.push(platform + ' ' + handle + ': ' + error);
    else record(platform, handle, null);
  };

  for (const h of igHandles) {
    await read('instagram', h, async () => {
      await page.goto('https://www.instagram.com/' + h + '/', { waitUntil: 'domcontentloaded', timeout: 45000 });
      const meta = page.locator('meta[property="og:description"]');
      if (!(await meta.count())) {
        // A deleted or renamed account says so in the page body. That is not a
        // glitch worth retrying, and the card is now linking to a dead profile.
        await page.waitForLoadState('load').catch(() => {});
        if (/Profile isn.t available|Page isn.t available/i.test(await page.locator('body').innerText())) {
          throw new Error('profile is not available on Instagram (removed or renamed?); the card links to it');
        }
      }
      return parseInstagram(await meta.getAttribute('content', { timeout: 15000 }));
    });
    // A short pause between profiles keeps Instagram from rate-limiting the run.
    await page.waitForTimeout(2500 + Math.random() * 2500);
  }

  for (const h of ytHandles) {
    await read('youtube', h, async () => {
      await page.goto('https://www.youtube.com/' + h, { waitUntil: 'domcontentloaded', timeout: 45000 });
      const fromData = parseYoutubeChannel(await page.content(), h);
      if (fromData) return fromData;
      // Now and then YouTube serves a variant without the count in the page
      // data. The rendered channel header ("@handle • 3.88K subscribers •
      // 48 videos") shows only this channel's own figures, so read it there.
      const header = page.locator('#page-header, yt-page-header-renderer').first();
      await header.waitFor({ timeout: 15000 }).catch(() => {});
      return parseYoutube(await header.innerText().catch(() => ''));
    });
  }
} catch (e) {
  // The browser died part-way (window closed, PC going to sleep). Every count
  // read before that is still good, so carry on and publish those rather than
  // throwing the whole run away.
  problems.push('browser stopped early, published what was read before it: ' + e.message.split('\n')[0]);
} finally {
  await browser.close().catch(() => {});
}

log('read ' + igHandles.size + ' Instagram and ' + ytHandles.size + ' YouTube account(s); ' + changed + ' changed');
for (const p of problems) log('  ! ' + p);

if (!changed) {
  log('nothing changed; page left as it is');
  process.exit(problems.length ? 1 : 0);
}

next.updatedAt = today;
writeFileSync(FOLLOWERS_FILE, JSON.stringify(next, null, 2) + '\n', 'utf8');

const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
try {
  run('node tools/build.mjs');
  run('node --test "tools/*.test.mjs"');
} catch {
  log('build or tests failed; nothing pushed');
  process.exit(1);
}

if (PUSH) {
  try {
    run('git add tools/followers.json index.html sitemap.xml CONTENT-NEEDED.md');
    run('git commit -m "Update follower counts (' + changed + ' changed)"');
    run('git pull --rebase --autostash');
    run('git push');
    log('pushed; Vercel will redeploy');
  } catch {
    log('git commit or push failed; the new counts are saved locally only');
    process.exit(1);
  }
} else {
  log('counts saved and page rebuilt; run with --push to publish');
}
