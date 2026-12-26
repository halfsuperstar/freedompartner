// Run "npm run build" after changing any file outside data/. It lists the app's files in sw.js, so phones pick up the new version.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url).pathname;
const walk = d => readdirSync(root + d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(`${d}/${f.name}`) : [`${d}/${f.name}`]);
const files = ['index.html', 'manifest.webmanifest', ...['css', 'js', 'fonts', 'images'].flatMap(walk)].filter(f => !/\.txt$/.test(f)).sort();
const h = createHash('sha256');
for (const f of files) h.update(f).update(readFileSync(root + f));
const sw = readFileSync(root + 'sw.js', 'utf8');
const out = sw.replace(/^const VERSION = .*$/m, `const VERSION = '${h.digest('hex').slice(0, 10)}';`)
  .replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])};`)
  .replace(/^const DATA_FILES = .*$/m, `const DATA_FILES = ${JSON.stringify(walk('data').sort())};`);
if (process.argv.includes('--check')) { if (out !== sw) { console.log('sw.js is out of date. Run npm run build.'); process.exit(1); } console.log('sw.js is up to date'); }
else { writeFileSync(root + 'sw.js', out); console.log(`${files.length} files`); }
