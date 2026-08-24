// Transcodes the edit masters in VIDEOS/ into web-playable files.
// Run: npm run videos            (all of them, skipping what is already current)
//      npm run videos -- bgauss  (just the ones whose slug contains "bgauss")
//
// This is NOT part of `npm run build`, and deliberately so. Vercel builds from
// the git repo, the masters are 605MB and are not in it, and there is no
// ffmpeg on the build image. So the rule that holds for images — source in the
// repo, output generated and gitignored — is inverted here: the masters stay
// on your machine, and the small web files are committed.
//
// Re-run it whenever you add a master or change a poster time. Output that is
// already newer than its master is left alone, so a re-run is cheap.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { videos } from './videos.mjs';

const SRC_DIR = 'VIDEOS/Edited videos';
const VID_OUT = 'assets/video';
const IMG_OUT = 'assets/img/video';

// 720x1280 rather than the master's 1080x1920: the tile renders about 300px
// wide, and full screen on a phone is 1080 of physical pixels at most. It is
// the difference between a 5MB file and a 13MB one for no visible change.
const WIDTH = 720;
const HEIGHT = 1280;

const ff = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' });

const only = process.argv[2];
mkdirSync(VID_OUT, { recursive: true });
mkdirSync(IMG_OUT, { recursive: true });

let built = 0;
let skipped = 0;

for (const v of videos) {
  if (only && !v.slug.includes(only)) continue;

  const src = join(SRC_DIR, v.source);
  if (!existsSync(src)) {
    console.error('  ! missing master: ' + src);
    continue;
  }
  const mp4 = join(VID_OUT, v.slug + '.mp4');
  const jpg = join(IMG_OUT, v.slug + '.jpg');

  const current = existsSync(mp4) && existsSync(jpg)
    && statSync(mp4).mtimeMs > statSync(src).mtimeMs
    && statSync(jpg).mtimeMs > statSync(src).mtimeMs;
  if (current) { skipped++; continue; }

  process.stdout.write('  ' + v.slug + ' … ');

  // fps=30 because the masters are 60 and nothing here is motion that needs
  // it; it halves the frame count before the encoder ever sees it.
  // +faststart moves the index to the front so the file plays while it loads
  // rather than only after — without it a click sits doing nothing.
  ff(['-i', src,
    '-vf', 'fps=30,scale=' + WIDTH + ':' + HEIGHT + ':flags=lanczos',
    '-c:v', 'libx264', '-profile:v', 'high', '-crf', '30', '-preset', 'medium',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '96k', '-ac', '2',
    '-movflags', '+faststart',
    mp4]);

  // -ss before -i seeks by keyframe, which is fast and accurate enough for a
  // still. The time is per-video on purpose: several of these open on an
  // animated title card and close on a fade to black, so any fixed fraction
  // of the duration picks a bad frame for someone.
  ff(['-ss', String(v.posterAt), '-i', src, '-frames:v', '1',
    '-vf', 'scale=' + WIDTH + ':' + HEIGHT + ':flags=lanczos',
    '-q:v', '4', jpg]);

  const mb = (n) => (statSync(n).size / 1048576).toFixed(1) + 'MB';
  console.log(mb(mp4) + ' + poster');
  built++;
}

console.log('video assets: ' + built + ' built, ' + skipped + ' already current');
