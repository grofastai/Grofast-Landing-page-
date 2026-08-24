// One command rebuilds every generated part of the site from the image folders
// and the roster. Run: node tools/build.mjs
import { execSync } from 'node:child_process';

// build-sitemap runs after every page generator, so it sees the pages as they
// will actually ship rather than as they were on the last run.
for (const step of ['sync-images.mjs', 'build-hero.mjs', 'build-marquee.mjs', 'build-brands.mjs', 'build-videos.mjs', 'build-channels.mjs', 'build-sitemap.mjs', 'logo-report.mjs', 'content-todo.mjs']) {
  process.stdout.write('· ' + step + ' — ');
  execSync('node tools/' + step, { stdio: 'inherit' });
}
console.log('\nBuild complete.');
