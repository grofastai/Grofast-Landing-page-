// Prints how each client got its logo, so a wrong pairing shows up in the build
// output rather than only on the live page.
import { resolve, allFiles } from './logos.mjs';
import { brands } from './brands.mjs';

const used = new Set();
const rows = brands.map((b) => {
  const r = resolve(...(b.aliases || [b.name]));
  // b.logo is the decision that actually ships — it may come from a file kept
  // outside the managed folder, which `resolve` knows nothing about.
  const shipped = b.logo;
  if (shipped) used.add(shipped.split('/').pop());
  return {
    name: b.name,
    shipped,
    matched: r.path,
    score: r.score,
    via: r.name,
    legacy: Boolean(shipped && !r.path),
  };
});

const exact  = rows.filter((r) => r.matched && r.score === 1);
const fuzzy  = rows.filter((r) => r.matched && r.score < 1);
const legacy = rows.filter((r) => r.legacy);
const none   = rows.filter((r) => !r.shipped);

console.log(`  ${rows.length - none.length}/${rows.length} have a logo` +
  ` (${exact.length} exact, ${fuzzy.length} by similarity, ${legacy.length} legacy)`);
for (const r of fuzzy)  console.log(`    ~ ${r.name} → ${r.matched.split('/').pop()}  (${r.score.toFixed(2)} via "${r.via}")`);
for (const r of legacy) console.log(`    · ${r.name} → ${r.shipped}  (kept from before the managed folder)`);
for (const r of none)   console.log(`    · ${r.name} → monogram, no file matched`);

const spare = allFiles().filter((f) => !used.has(f));
if (spare.length) console.log('    unused files: ' + spare.join(', '));
