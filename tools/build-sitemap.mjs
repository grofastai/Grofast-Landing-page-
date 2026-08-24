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

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const ORIGIN = 'https://grofasttestimonials.vercel.app';
const SKIP_DIRS = new Set(['.git', 'node_modules', 'docs', 'tools', '.superpowers', '.vercel', 'IMAGES', 'shots']);

function servedHtml(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue;
      out.push(...servedHtml(full));
    } else if (entry.toLowerCase().endsWith('.html')) {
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

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map((p) => [
    '  <url>',
    '    <loc>' + p.loc + '</loc>',
    '    <lastmod>' + p.lastmod + '</lastmod>',
    '    <changefreq>weekly</changefreq>',
    '    <priority>' + p.priority + '</priority>',
    '  </url>',
  ].join('\n')),
  '</urlset>',
  '',
].join('\n');

writeFileSync(join(ROOT, 'sitemap.xml'), xml, 'utf8');
console.log('sitemap built with ' + pages.length + ' url' + (pages.length === 1 ? '' : 's'));
