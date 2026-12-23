// Web build for GitHub Pages, which serves the app from a folder and has no routing.
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

execFileSync('npx', ['expo', 'export', '--clear', '--platform', 'web', '--output-dir', 'dist'], { stdio: 'inherit' });

const base = JSON.parse(readFileSync('app.json', 'utf8')).expo.experiments.baseUrl;
let html = readFileSync('dist/index.html', 'utf8');
for (const file of ['/manifest.json', '/icon.png', '/sw.js']) {
  if (!html.includes(file)) throw new Error(`${file} missing in index.html`);
  html = html.replace(new RegExp(`(["'])${file}`), `$1${base}${file}`);
}
writeFileSync('dist/index.html', html);
copyFileSync('dist/index.html', 'dist/404.html'); // direct links such as /join/CODE
writeFileSync('dist/.nojekyll', ''); // otherwise the _expo folder is not served
