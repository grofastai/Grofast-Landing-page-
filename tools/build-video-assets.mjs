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
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { videos } from './videos.mjs';

const SRC_DIR = 'VIDEOS/Edited videos';
const MANIFEST = 'tools/videos.mjs';
const VID_OUT = 'assets/video';
const IMG_OUT = 'assets/img/video';
const META = 'tools/video-meta.json';

// 720x1280 rather than the master's 1080x1920: the tile renders about 300px
// wide, and full screen on a phone is 1080 of physical pixels at most. It is
// the difference between a 5MB file and a 13MB one for no visible change.
const WIDTH = 720;
const HEIGHT = 1280;

const ff = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' });

/** Seconds of the finished file, rounded — for the VideoObject duration. */
const seconds = (file) => Math.round(Number(execFileSync('ffprobe',
  ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
  { encoding: 'utf8' }).trim()));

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
  const srcTime = statSync(src).mtimeMs;
  const older = (out, than) => !existsSync(out) || statSync(out).mtimeMs <= than;

  const needsVideo = older(mp4, srcTime);
  // The poster also goes stale when posterAt changes, and posterAt lives in
  // videos.mjs — not in the master. Comparing only against the master meant
  // retiming a poster silently did nothing, which is the sort of no-op that
  // gets blamed on ffmpeg for an hour.
  const needsPoster = older(jpg, Math.max(srcTime, statSync(MANIFEST).mtimeMs));
  if (!needsVideo && !needsPoster) { skipped++; continue; }

  process.stdout.write('  ' + v.slug + ' … ');
  const done = [];

  if (needsVideo) {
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
    done.push((statSync(mp4).size / 1048576).toFixed(1) + 'MB');
  }

  if (needsPoster) {
    // -ss before -i seeks by keyframe, which is fast and accurate enough for a
    // still. The time is per-video on purpose: these open on an animated title
    // card, several cut to a screen recording of an Instagram grid partway
    // through, and one closes on a fade to black — so any fixed fraction of
    // the duration picks a frame with no client in it for someone.
    ff(['-ss', String(v.posterAt), '-i', src, '-frames:v', '1',
      '-vf', 'scale=' + WIDTH + ':' + HEIGHT + ':flags=lanczos',
      '-q:v', '4', jpg]);
    done.push('poster @' + v.posterAt + 's');
  }

  console.log(done.join(' + '));
  built++;
}

// The durations are measured here and written down, because the VideoObject
// markup needs them and `npm run build` has no ffprobe when it runs on Vercel.
// Committed alongside the mp4s for the same reason they are.
const meta = {};
for (const v of videos) {
  if (!v.slug) continue;
  const mp4 = join(VID_OUT, v.slug + '.mp4');
  if (existsSync(mp4)) meta[v.slug] = { seconds: seconds(mp4), bytes: statSync(mp4).size };
}
writeFileSync(META, JSON.stringify(meta, null, 2) + '\n', 'utf8');

console.log('video assets: ' + built + ' built, ' + skipped + ' already current');
console.log('wrote ' + META + ' for ' + Object.keys(meta).length + ' video(s)');
