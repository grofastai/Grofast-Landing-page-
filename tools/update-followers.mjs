// Reads every follower count the site shows, from Instagram and YouTube, and
// writes them to tools/followers.json.
//
//   npm run followers                  read the counts, rebuild the page, run the tests
//   npm run followers -- --push        ...and commit and push, which redeploys Vercel
//   ... --no-browser                   APIs only (the cloud run; see below)
//
// Two ways of reading, in this order:
// 1. The official APIs (tools/api-readers.mjs), when their keys are set. These
//    work anywhere, which is what lets GitHub Actions run this twice a day
//    whether or not the PC is on (.github/workflows/followers.yml).
// 2. The Chrome on this PC, through Playwright, for whatever the APIs could
//    not read: no keys yet, or an Instagram account that is personal rather
//    than Business/Creator. Instagram blocks a browser on a cloud server, so
//    the cloud run passes --no-browser and leaves those to the PC.
//
// What it will not do:
// - change a "Before" figure. Those are history, entered by hand.
// - accept a reading that has collapsed by more than 30% since the last good
//   one (followers-lib.mjs, MAX_DROP). That is almost always a login wall or a
//   half-loaded page. The old figure stays and the run says so.
// - push when the tests fail. The page is left as it was on GitHub.
import { writeFileSync, mkdirSync, appendFileSync, existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

// Keys for the APIs, on the PC. In the cloud they come from GitHub secrets.
if (existsSync('.env')) process.loadEnvFile('.env');

// The cloud and the PC both publish counts. Start from the latest published
// copy, or this run's edits land on stale lines and the push conflicts — which
// is exactly what happened when the PC caught up on a missed run after the
// cloud had already published.
if (process.argv.includes('--push')) {
  try {
    execSync('git pull --rebase --autostash', { stdio: 'inherit' });
  } catch {
    console.error('could not update from GitHub first; carrying on with the local copy');
  }
}

const { brands } = await import('./brands.mjs');
const { channels } = await import('./channels.mjs');
const { readLive, FOLLOWERS_FILE } = await import('./live.mjs');
const { parseInstagram, parseYoutube, parseYoutubeChannel, believable, instagramHandle } = await import('./followers-lib.mjs');
const api = await import('./api-readers.mjs');

const PUSH = process.argv.includes('--push');
const NO_BROWSER = process.argv.includes('--no-browser');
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
const problems = [];   // worth a look, but the run carries on
let fatal = false;     // a key is wrong: the run should be marked as failed
let changed = 0;
let readOk = 0;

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
  readOk++;
  if (count !== was) {
    changed++;
    log('  ' + platform + ' ' + handle + ': ' + (was ?? '—') + ' → ' + count);
  }
  next[platform][key] = { count, checkedAt: today };
};

// ---- 1. APIs. Whatever they cannot read is left for the browser.
const igLeft = new Set(igHandles);
const ytLeft = new Set(ytHandles);

const viaApi = async (platform, handles, left, fn) => {
  for (const h of handles) {
    try {
      record(platform, h, await fn(h));
      left.delete(h);
    } catch (e) {
      if (e.kind === 'auth') {
        // Every call will fail the same way; say it once and stop trying.
        problems.push(e.message);
        fatal = true;
        return;
      }
      if (e.kind !== 'not-business' || NO_BROWSER) problems.push(platform + ' ' + h + ': ' + e.message);
    }
  }
};

if (api.instagramApiReady()) await viaApi('instagram', igHandles, igLeft, api.instagramViaApi);
if (api.youtubeApiReady()) await viaApi('youtube', ytHandles, ytLeft, api.youtubeViaApi);

// ---- 2. The browser, for the rest.
if (NO_BROWSER) {
  for (const h of igLeft) if (!api.instagramApiReady()) problems.push('instagram ' + h + ': no API key and no browser; kept the old count');
  for (const h of ytLeft) if (!api.youtubeApiReady()) problems.push('youtube ' + h + ': no API key and no browser; kept the old count');
} else if (igLeft.size || ytLeft.size) {
  const { chromium } = await import('playwright-core');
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

    for (const h of igLeft) {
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

    for (const h of ytLeft) {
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
}

const how = [api.instagramApiReady() && 'Instagram API', api.youtubeApiReady() && 'YouTube API',
  !NO_BROWSER && (igLeft.size || ytLeft.size) && 'browser'].filter(Boolean).join(' + ') || 'nothing';
log('read ' + readOk + ' of ' + (igHandles.size + ytHandles.size) + ' account(s) via ' + how + '; ' + changed + ' changed');
for (const p of problems) log('  ! ' + p);

// A run that read nothing at all is broken, not quiet.
if (readOk === 0) fatal = true;

if (!changed) {
  log('nothing changed; page left as it is');
  process.exit(fatal ? 1 : 0);
}

next.updatedAt = today;
writeFileSync(FOLLOWERS_FILE, JSON.stringify(next, null, 2) + '\n', 'utf8');

const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
try {
  run('node tools/build.mjs');
  // Name the files rather than pass a glob: Node 20 does not expand one, so
  // "tools/*.test.mjs" failed every run on a PC still on Node 20.
  const tests = readdirSync('tools').filter((f) => f.endsWith('.test.mjs')).map((f) => '"tools/' + f + '"');
  run('node --test ' + tests.join(' '));
} catch {
  log('build or tests failed; nothing pushed');
  process.exit(1);
}

if (PUSH) {
  try {
    run('git add tools/followers.json index.html sitemap.xml CONTENT-NEEDED.md');
    run('git commit -m "Update follower counts (' + changed + ' changed)"');
    // If the other runner published while this one was reading, its commit
    // touches the same generated lines. This run's readings are the newer
    // ones, so on a conflict they win ("theirs" is the commit being replayed).
    run('git pull --rebase --autostash -X theirs');
    run('git push');
    log('pushed; Vercel will redeploy');
  } catch {
    log('git commit or push failed; the new counts are saved locally only');
    process.exit(1);
  }
} else {
  log('counts saved and page rebuilt; run with --push to publish');
}
process.exit(fatal ? 1 : 0);
