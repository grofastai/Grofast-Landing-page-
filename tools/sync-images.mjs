// Copies the image folders you edit into the ones the site serves, so dropping
// a logo into IMAGES/ is all that is needed. Filenames are normalised on the
// way through ("MANOHAR & CO .png" -> "manohar-and-co.png") so the name-based
// logo lookup keeps working whatever the file is called.
import { readdirSync, mkdirSync, existsSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { dekey, dekeyInset } from './dekey.mjs';
import { lightenForDark } from './on-dark.mjs';

const PAIRS = [
  // onDark: this set is the only one that runs on black. The main set feeds
  // the hero cards and the brand cards, both of which are white surfaces, so
  // a mark that gets lightened for the strip must stay dark there.
  { from: 'IMAGES/MAIN BRANDS', to: 'assets/img/main', onDark: false },
  { from: 'IMAGES/ALL BRANDS LOGO', to: 'assets/img/all', onDark: true },
];
const IMAGE = /\.(png|jpe?g|webp)$/i;
const MAX_W = 400;          // logos never render wider than this

const normalise = (name) => {
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  return name.slice(0, name.lastIndexOf('.'))
    .trim().replace(/&/g, 'and').replace(/\s+/g, '-')
    .replace(/[^A-Za-z0-9-]/g, '').toLowerCase() + ext;
};

let written = 0;
const keyed = [];
const lightened = [];

for (const { from, to, onDark } of PAIRS) {
  if (!existsSync(from)) { console.log('  (no folder ' + from + ' — skipped)'); continue; }
  mkdirSync(to, { recursive: true });
  const want = new Set();
  for (const file of readdirSync(from).filter((f) => IMAGE.test(f))) {
    const target = normalise(file);
    want.add(target);
    const src = join(from, file);
    const dst = join(to, target);
    // Always rebuild. Skipping on mtime looked like a cheap win, but git does
    // not preserve modification times — after a checkout the copy can look
    // newer than a source that actually changed, and a stale logo would ship.
    // Fifty-odd images cost about two seconds; correctness is worth more.
    const { data, info } = await sharp(src)
      .resize({ width: MAX_W, withoutEnlargement: true })
      .ensureAlpha()
      .raw().toBuffer({ resolveWithObject: true });
    // Logos that ship as a mark on a solid rectangle get that rectangle
    // removed, so nothing draws a box around the logo on the page.
    let share = dekey(data, info.width, info.height);
    if (share === null) share = dekeyInset(data, info.width, info.height);
    if (share !== null) keyed.push(target + ' (' + Math.round(share * 100) + '% plate)');
    if (onDark && lightenForDark(data, info.width, info.height)) lightened.push(target);
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
      .png({ compressionLevel: 9, palette: true })
      .toFile(dst);
    written++;
  }
  // Drop images whose source has been removed, so deleting a logo removes it
  // from the site rather than leaving it live.
  for (const existing of readdirSync(to).filter((f) => IMAGE.test(f))) {
    if (!want.has(existing)) { rmSync(join(to, existing)); console.log('  removed ' + to + '/' + existing); }
  }
}

console.log('resized ' + written + ' image(s)'
  + (keyed.length ? '; removed a background plate from ' + keyed.length : ''));
for (const k of keyed) console.log('    keyed out ' + k);
if (lightened.length) console.log('  lightened ' + lightened.length
  + ' greyscale mark(s) for the black strip: ' + lightened.join(', '));
