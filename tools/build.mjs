// One command rebuilds every generated part of the site from the image folders
// and the roster. Run: node tools/build.mjs
import { execSync } from 'node:child_process';

for (const step of ['sync-images.mjs', 'build-hero.mjs', 'build-marquee.mjs', 'build-brands.mjs', 'build-videos.mjs', 'build-edit.mjs', 'logo-report.mjs', 'content-todo.mjs']) {
  process.stdout.write('· ' + step + ' — ');
  execSync('node tools/' + step, { stdio: 'inherit' });
}
console.log('\nBuild complete.');
