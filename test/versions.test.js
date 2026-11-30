// HomeBase installs a file only when its fingerprint matches, and updates only to a higher version: so a plugin that
// differs from the published one (origin/main) must carry a new version. Skipped where there is no published copy.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const plain = (s) => s.replace(/\r\n/g, '\n');
const version = (s) => /@version\s+(\S+)/.exec(s)[1];
const published = (file) => {
  try { return plain(execFileSync('git', ['-C', root, 'show', `origin/main:${file}`], { stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8')); } catch { return null; }
};

test('every plugin that changed since it was published has a new version', () => {
  const stale = fs.readdirSync(path.join(root, 'plugins')).filter((name) => {
    const file = `plugins/${name}/${name}.plugin.js`;
    const old = published(file);
    const now = plain(fs.readFileSync(path.join(root, file), 'utf8'));
    return old !== null && old !== now && version(old) === version(now);
  });
  assert.deepEqual(stale, [], 'raise their @version (HomeBase too, when its catalogue changes)');
});
