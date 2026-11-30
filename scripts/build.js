// Copies the shared code into each plugin file, between its markers, so every plugin stays one installable file:
//
//   /* @shared pure base media */
//   ... (filled in from shared/pure.js, shared/base.js, shared/media.js) ...
//   /* @end shared */
//
//   node scripts/build.js          refresh every plugin
//   node scripts/build.js --check  fail if any plugin's shared code is out of date (used by CI)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const marker = /(\/\* @shared ([a-z ]+) \*\/\n)[\s\S]*?(\/\* @end shared \*\/)/;
let stale = 0;
let built = 0;

for (const dir of fs.readdirSync(path.join(root, 'plugins'))) {
  for (const file of fs.readdirSync(path.join(root, 'plugins', dir)).filter((f) => f.endsWith('.plugin.js'))) {
    const full = path.join(root, 'plugins', dir, file);
    const text = fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n');
    const m = marker.exec(text);
    if (!m) continue;
    const parts = m[2].trim().split(/\s+/);
    const shared = parts.map((p) => fs.readFileSync(path.join(root, 'shared', `${p}.js`), 'utf8').replace(/\r\n/g, '\n').trimEnd()).join('\n\n');
    const next = text.replace(marker, `$1${shared}\n$3`);
    built += 1;
    if (next === text) continue;
    stale += 1;
    if (check) console.error(`out of date: plugins/${dir}/${file} (run npm run build)`);
    else fs.writeFileSync(full, next);
  }
}
// HomeBase's catalogue: each other plugin's version and fingerprint, so it installs only the very files made here.
{
  const crypto = require('crypto');
  const home = path.join(root, 'plugins', 'HomeBase', 'HomeBase.plugin.js');
  const family = fs.readFileSync(path.join(root, 'shared', 'family.js'), 'utf8');
  const entries = [...family.matchAll(/^  \['(\w+)', '([^']*)'(?:, '(\w+)')?\]/gm)]
    .filter(([, name]) => name !== 'HomeBase')
    .map(([, name, what, group]) => {
      const source = fs.readFileSync(path.join(root, 'plugins', name, `${name}.plugin.js`), 'utf8').replace(/\r\n/g, '\n');
      const version = /@version\s+(\S+)/.exec(source)[1];
      const sha256 = crypto.createHash('sha256').update(source, 'utf8').digest('hex');
      return `  { name: '${name}', version: '${version}', group: '${group || 'favourites'}', what: '${what}', sha256: '${sha256}' }`;
    });
  const text = fs.readFileSync(home, 'utf8').replace(/\r\n/g, '\n');
  const next = text.replace(/(\/\* @catalogue \*\/\n)[\s\S]*?(\/\* @end catalogue \*\/)/, (m, a, b) => `${a}const CATALOGUE = [\n${entries.join(',\n')}\n];\n${b}`);
  if (next !== text) {
    stale += 1;
    if (check) console.error('out of date: the HomeBase catalogue (run npm run build)');
    else fs.writeFileSync(home, next);
  }
}
console.log(`${built} plugin(s) use shared code${stale ? `, ${stale} ${check ? 'out of date' : 'rebuilt'}` : ', all up to date'}`);
if (check && stale) process.exit(1);
