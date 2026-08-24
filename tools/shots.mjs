// Renders the site to PNGs so it can actually be looked at. Run: npm run shots
//
// Every defect this session that tests could not catch — a headline set in red
// on red, two hero buttons pointing at ids that did not exist, a grid item
// stranded alone on a row, seven case-study beats stretched into empty
// capsules — was invisible until the page was rendered. This makes that a
// command rather than something improvised each time.
//
// Uses the Chrome already installed on the machine. Nothing is added to
// package.json, and the build does not depend on this.
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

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

// Chrome will not open a window narrower than about 485px, so a phone-width
// screenshot taken with --window-size is really a crop of a wider layout —
// which once had me "fixing" a horizontal overflow the page never had. The
// page is loaded inside an iframe of the exact width instead, which gives it a
// genuine narrow viewport.
const SEP = String.fromCharCode(92);   // a backslash, kept out of the literal
const HARNESS = '_shot.html';
// Absolute: Chrome resolves --screenshot against its own working directory,
// and a relative path here wrote no file at all while still exiting cleanly.
const OUT = process.cwd().split(SEP).join('/') + '/shots';
const shot = (name, { page, width, height, scrollTo }) => {
  const scroll = scrollTo
    ? "var w=this.contentWindow,t=w.document.getElementById('" + scrollTo + "');"
      + "if(t)w.scrollTo(0,t.getBoundingClientRect().top+w.scrollY-30);"
    : '';
  writeFileSync(HARNESS, [
    '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#333">',
    '<iframe id="f" src="' + page + '" style="width:' + width + 'px;height:' + height + 'px;border:0"></iframe>',
    '<scr' + 'ipt>',
    "document.getElementById('f').addEventListener('load',function(){" + scroll + '});',
    '</scr' + 'ipt>',
  ].join(String.fromCharCode(10)), 'utf8');

  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--allow-file-access-from-files',
    '--window-size=' + (width + 30) + ',' + (height + 30),
    '--virtual-time-budget=9000',
    '--screenshot=' + OUT + '/' + name + '.png',
    'file:///' + process.cwd().split(SEP).join('/') + '/' + HARNESS,
  ], { stdio: 'ignore' });
  console.log('  shots/' + name + '.png');
};

const SHOTS = [
  ['home-desktop', { page: 'index.html', width: 1280, height: 900 }],
  ['home-wall', { page: 'index.html', width: 1280, height: 900, scrollTo: 'act-brands' }],
  ['home-method', { page: 'index.html', width: 1280, height: 2100, scrollTo: 'act-method' }],
  ['home-phone-method', { page: 'index.html', width: 390, height: 1700, scrollTo: 'act-method' }],
  ['home-phone', { page: 'index.html', width: 390, height: 1100 }],
  ['home-phone-wall', { page: 'index.html', width: 390, height: 900, scrollTo: 'act-brands' }],
  ['home-videos', { page: 'index.html', width: 1280, height: 900, scrollTo: 'act-videos-wall' }],
  ['home-phone-videos', { page: 'index.html', width: 390, height: 1200, scrollTo: 'act-videos-wall' }],
  ['home-services', { page: 'index.html', width: 1280, height: 1000, scrollTo: 'act-services' }],
  ['home-phone-services', { page: 'index.html', width: 390, height: 1200, scrollTo: 'act-services' }],
  ['home-voice', { page: 'index.html', width: 1280, height: 900, scrollTo: 'act-voice' }],
  ['home-phone-voice', { page: 'index.html', width: 390, height: 1200, scrollTo: 'act-voice' }],
  ['home-areas', { page: 'index.html', width: 1280, height: 900, scrollTo: 'act-areas' }],
  ['home-faq', { page: 'index.html', width: 1280, height: 1000, scrollTo: 'act-faq' }],
  ['home-phone-faq', { page: 'index.html', width: 390, height: 1200, scrollTo: 'act-areas' }],
  ['home-contact', { page: 'index.html', width: 1280, height: 900, scrollTo: 'act-ask' }],
  ['home-phone-contact', { page: 'index.html', width: 390, height: 1200, scrollTo: 'act-ask' }],
];

mkdirSync('shots', { recursive: true });
const only = process.argv[2];
console.log('rendering with ' + CHROME);
for (const [name, opts] of SHOTS) {
  if (only && !name.includes(only)) continue;
  shot(name, opts);
}
rmSync(HARNESS, { force: true });
