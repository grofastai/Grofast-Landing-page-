// Renders tools/og-card.html to assets/img/og.jpg — the image WhatsApp,
// LinkedIn, Facebook and X show when someone shares the site.
//
// Run: node tools/build-og.mjs   (not part of npm run build: it needs Chrome,
// and the card only changes when the headline or the mark does.)
import { execFileSync } from 'node:child_process';
import { existsSync, statSync, rmSync } from 'node:fs';
import sharp from 'sharp';
import { join } from 'node:path';

const SEP = String.fromCharCode(92);
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));

if (!CHROME) {
  console.error('No Chrome found. Set CHROME=/path/to/chrome and re-run.');
  process.exit(1);
}

const root = process.cwd().split(SEP).join('/');
const tmp = root + '/assets/img/og.tmp.png';
const out = root + '/assets/img/og.jpg';

// Exactly 1200x630 at scale 1: the frame every platform crops its preview from.
execFileSync(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--allow-file-access-from-files',
  '--window-size=1200,630',
  '--virtual-time-budget=9000',
  '--screenshot=' + tmp,
  'file:///' + root + '/tools/og-card.html',
], { stdio: 'ignore' });

if (!existsSync(tmp)) throw new Error('Chrome wrote no file to ' + tmp);

// JPEG, not PNG: the card is a large smooth gradient, which is the one thing
// PNG is worst at — 231KB against 60-odd for a quality no eye can tell apart
// at preview size. Every platform that reads og:image accepts JPEG.
await sharp(tmp).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toFile(out);
rmSync(tmp);
console.log('og image built — ' + (statSync(out).size / 1024).toFixed(0) + 'KB at 1200x630');
