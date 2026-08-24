// Writes sitemap.xml from the HTML files a static deploy would actually serve.
// Run: node tools/build-sitemap.mjs
//
// Generated rather than hand-kept for the same reason the brand grid is: a
// sitemap listing a page that no longer exists, or missing one that does, is
// worse than no sitemap at all, and nobody remembers to edit it. A page that
// asks not to be indexed is skipped — listing it contradicts its own head.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';
import { ORIGIN, abs } from './site.mjs';
import { videos, videoTitle, videoDescription } from './videos.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const meta = JSON.parse(readFileSync(join(ROOT, 'tools/video-meta.json'), 'utf8'));
const SKIP_DIRS = new Set(['.git', 'node_modules', 'docs', 'tools', '.superpowers', '.vercel', 'IMAGES', 'shots']);

function servedHtml(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue;
      out.push(...servedHtml(full));
    } else if (entry.toLowerCase().endsWith('.html') && !entry.startsWith('_')) {
      // A leading underscore marks a file the site never serves. tools/shots.mjs
      // writes _shot.html to the root while it screenshots and deletes it after,
      // so a build that overlapped a shot run picked it up as a page — and
      // https://…/_shot.html duly shipped in the sitemap, pointing Google at a
      // 404. Gitignoring it was not enough: this walks the filesystem.
      out.push(full);
    }
  }
  return out;
}

const pages = [];
for (const file of servedHtml(ROOT)) {
  const html = readFileSync(file, 'utf8');
  if (/name="robots" content="noindex/.test(html)) continue;
  const path = relative(ROOT, file).split(sep).join('/');
  pages.push({
    // A directory index is served at its folder, so "/" beats "/index.html":
    // both resolve, and only one of them is the canonical the page declares.
    loc: ORIGIN + '/' + path.replace(/(^|\/)index\.html$/, '$1'),
    lastmod: statSync(file).mtime.toISOString().slice(0, 10),
    priority: path === 'index.html' ? '1.0' : '0.7',
  });
}

pages.sort((a, b) => a.loc.localeCompare(b.loc));

// XML, not HTML: a bare & in "Nisha & Bala" makes the whole sitemap unparseable
// and Search Console rejects the file rather than the one entry.
const xesc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// The VideoObject markup on the page tells a crawler what a video is once it
// has found it. This is what gets it found: Google's video index is fed from
// the sitemap extension far more reliably than from on-page markup alone.
// All five live on the home page, and one <url> may carry many <video:video>.
const videoEntries = (loc) => {
  if (loc !== ORIGIN + '/') return [];
  return videos.filter((v) => v.slug && meta[v.slug]).map((v) => [
    '    <video:video>',
    '      <video:thumbnail_loc>' + xesc(abs('assets/img/video/' + v.slug + '.jpg')) + '</video:thumbnail_loc>',
    '      <video:title>' + xesc(videoTitle(v)) + '</video:title>',
    '      <video:description>' + xesc(videoDescription(v)) + '</video:description>',
    '      <video:content_loc>' + xesc(abs('assets/video/' + v.slug + '.mp4')) + '</video:content_loc>',
    '      <video:duration>' + meta[v.slug].seconds + '</video:duration>',
    '      <video:publication_date>' + v.published + '</video:publication_date>',
    '      <video:family_friendly>yes</video:family_friendly>',
    '      <video:requires_subscription>no</video:requires_subscription>',
    '      <video:live>no</video:live>',
    '    </video:video>',
  ].join('\n'));
};

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
  '        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
  ...pages.map((p) => [
    '  <url>',
    '    <loc>' + p.loc + '</loc>',
    '    <lastmod>' + p.lastmod + '</lastmod>',
    '    <changefreq>weekly</changefreq>',
    '    <priority>' + p.priority + '</priority>',
    ...videoEntries(p.loc),
    '  </url>',
  ].join('\n')),
  '</urlset>',
  '',
].join('\n');

writeFileSync(join(ROOT, 'sitemap.xml'), xml, 'utf8');
console.log('sitemap built with ' + pages.length + ' url' + (pages.length === 1 ? '' : 's'));
