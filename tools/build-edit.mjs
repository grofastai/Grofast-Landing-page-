// Writes the client list into edit.html, so the edit page always offers exactly
// the clients the site was built from. Run via tools/build.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { brands } from './brands.mjs';

const NL = String.fromCharCode(10);

const clients = brands
  .filter((b) => b.personalBranding)
  .map((b) => ({
    slug: b.slug,
    name: b.name,
    before: b.metrics.startFollowers || '',
    now: b.metrics.nowFollowers || '',
    asOf: '',
  }));

const block = [
  '  <!-- CLIENTS:START -->',
  '  <script id="clients" type="application/json">',
  '  ' + JSON.stringify(clients),
  '  </script>',
  '  <!-- CLIENTS:END -->',
].join(NL);

const html = readFileSync('edit.html', 'utf8');
const marker = /  <!-- CLIENTS:START -->[\s\S]*?<!-- CLIENTS:END -->/;
const out = marker.test(html)
  ? html.replace(marker, block)
  : html.replace('  <div id="list"></div>', block + NL + NL + '  <div id="list"></div>');

writeFileSync('edit.html', out, 'utf8');
console.log('edit page lists ' + clients.length + ' clients');
