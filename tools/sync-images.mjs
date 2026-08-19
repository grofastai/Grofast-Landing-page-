// Copies the image folders you edit into the ones the site serves, so dropping
// a logo into IMAGES/ is all that is needed. Filenames are normalised on the
// way through ("MANOHAR & CO .png" -> "manohar-and-co.png") so the name-based
// logo lookup keeps working whatever the file is called.
import { readdirSync, mkdirSync, existsSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { lightenForDark } from './on-dark.mjs';

const PAIRS = [
  // onDark: the strip runs on black, so its marks are lightened in place.
  //
  // The main set is used on both kinds of ground — white hero cards and, now,
  // dark brand cards — so it cannot be lightened in place. It keeps its dark
  // artwork and, for the marks that would otherwise disappear, also writes a
  // lightened copy into assets/img/main-dark for the dark cards to use.
  // main renders largest: 200px brand cards and the 140px case-study hero.
  { from: 'IMAGES/MAIN BRANDS', to: 'assets/img/main', onDark: false, darkVariants: 'assets/img/main-dark', maxWidth: 400 },
  // all is the scrolling strip only, where a logo is never wider than 124px.
  { from: 'IMAGES/ALL BRANDS LOGO', to: 'assets/img/all', onDark: true, maxWidth: 260 },
  // Grofast's own mark and the platform icons. Never lightened: the logo is
  // drawn with a white outline that carries it on any ground, and the platform
  // icons are each brand's own colour, which is not ours to alter.
  // brand is the 44px header mark and the 48px platform icons.
  { from: 'IMAGES/OUR BRAND ASSEST AND DESIGN', to: 'assets/img/brand', onDark: false, maxWidth: 200 },
];
const IMAGE = /\.(png|jpe?g|webp)$/i;
// Each set gets the width it actually needs at 2x, not one number for all of
// them. The strip's logos render at 124px and were being shipped at 400 —
// three times the pixels a retina screen can use, 38 times over.
const DEFAULT_MAX_W = 400;

const normalise = (name) => {
  const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  return name.slice(0, name.lastIndexOf('.'))
    .trim().replace(/&/g, 'and').replace(/\s+/g, '-')
    .replace(/[^A-Za-z0-9-]/g, '').toLowerCase() + ext;
};

let written = 0;
const lightened = [];
const variants = [];
const wantDark = new Set();

for (const { from, to, onDark, darkVariants, maxWidth } of PAIRS) {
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
      .resize({ width: maxWidth || DEFAULT_MAX_W, withoutEnlargement: true })
      .ensureAlpha()
      .raw().toBuffer({ resolveWithObject: true });
    // A logo supplied with a background plate keeps it. We used to strip
    // those; the client's files are the client's files, and a plate is a
    // deliberate part of how some of these marks are drawn.
    if (onDark && lightenForDark(data, info.width, info.height)) lightened.push(target);

    if (darkVariants) {
      const copy = Uint8Array.prototype.slice.call(data);
      if (lightenForDark(copy, info.width, info.height)) {
        mkdirSync(darkVariants, { recursive: true });
        await sharp(copy, { raw: { width: info.width, height: info.height, channels: 4 } })
          .png({ compressionLevel: 9, palette: true })
          .toFile(join(darkVariants, target));
        wantDark.add(target);
        variants.push(target);
      }
    }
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

console.log('resized ' + written + ' image(s)');
// A logo that stops needing a light copy must lose the stale one, or the dark
// cards keep showing a version of a mark that no longer exists.
if (existsSync('assets/img/main-dark')) {
  for (const f of readdirSync('assets/img/main-dark').filter((f) => IMAGE.test(f))) {
    if (!wantDark.has(f)) { rmSync(join('assets/img/main-dark', f)); console.log('  removed stale light copy ' + f); }
  }
}
if (variants.length) console.log('  light copies for dark cards: ' + variants.join(', '));
if (lightened.length) console.log('  lightened ' + lightened.length
  + ' greyscale mark(s) for the black strip: ' + lightened.join(', '));
