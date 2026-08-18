// Injects the generated signal mesh into the light band. Run: node tools/build-mesh.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { mesh } from './mesh.mjs';

const block = [
  '<!-- MESH:START -->',
  '    <div class="meshfield" aria-hidden="true">',
  '      ' + mesh(),
  '    </div>',
  '    <!-- MESH:END -->',
].join('\n');

const idx = readFileSync('index.html', 'utf8');
const marker = /<!-- MESH:START -->[\s\S]*?<!-- MESH:END -->/;
// Test for the markers rather than for a changed string: the generator is
// deterministic, so a correct second run produces byte-identical output.
if (!marker.test(idx)) throw new Error('MESH markers not found in index.html');
writeFileSync('index.html', idx.replace(marker, block), 'utf8');
console.log('mesh built');
