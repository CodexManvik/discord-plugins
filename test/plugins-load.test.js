// Every plugin file loads in Node (nothing runs until BetterDiscord calls start), exports its class, and has what
// BetterDiscord needs: its header first, with name, author, version and description; start and stop.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const plugins = fs.readdirSync(path.join(root, 'plugins')).flatMap((d) => fs.readdirSync(path.join(root, 'plugins', d)).filter((f) => f.endsWith('.plugin.js')).map((f) => path.join(root, 'plugins', d, f)));

for (const file of plugins) {
  const name = path.basename(file, '.plugin.js');
  test(`${name}: header first, class exported, start and stop`, () => {
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(text.startsWith('/**\n') || text.startsWith('/**\r\n'), 'the header comes first');
    for (const tag of ['name', 'author', 'version', 'description']) assert.match(text.slice(0, 2000), new RegExp(`@${tag} \\S`), `@${tag}`);
    assert.match(text.slice(0, 2000), new RegExp(`@name ${name}\\b`));
    const P = require(file);
    assert.equal(typeof P, 'function');
    for (const m of ['start', 'stop']) assert.equal(typeof P.prototype[m], 'function', m);
    assert.doesNotMatch(text, /rosia|xorosiaxo/i, 'nothing of the private setup');
  });
}

test('the shared code in every plugin is up to date with shared/', () => {
  const { execFileSync } = require('child_process');
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build.js'), '--check'], { stdio: 'pipe' });
});
