const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const P = require('../HomeBase.plugin.js');

const root = path.resolve(__dirname, '..', '..');

test('the catalogue lists every other plugin with its real version and fingerprint', async () => {
  const others = fs.readdirSync(root).filter((n) => n !== 'HomeBase').sort();
  assert.deepEqual(P.CATALOGUE.map((e) => e.name).sort(), others);
  for (const e of P.CATALOGUE) {
    const source = fs.readFileSync(path.join(root, e.name, `${e.name}.plugin.js`), 'utf8');
    assert.equal(await P.sha256(source), e.sha256, e.name);
    assert.equal(/@version\s+(\S+)/.exec(source)[1], e.version, e.name);
  }
});

test('versions compare as numbers', () => {
  assert.equal(P.compareVersions('1.10.0', '1.9.0'), 1);
  assert.equal(P.stateOf({ version: '1.1.0' }, ''), 'missing');
  assert.equal(P.stateOf({ version: '1.1.0' }, '1.0.0'), 'update');
  assert.equal(P.stateOf({ version: '1.1.0' }, '2.0.0'), 'installed', 'never a step back');
});

test('a weak computer gets the lighter setup, and nothing irreversible is ever suggested', () => {
  assert.equal(P.tierOf({ cores: 4, memory: 8, ms: 60 }), 'light');
  assert.equal(P.tierOf({ cores: 16, memory: 8, ms: 400 }), 'light');
  assert.equal(P.tierOf({ cores: 12, memory: 8, ms: 60 }), 'capable');
  for (const tier of ['light', 'capable']) {
    for (const { name } of P.suggest(tier)) {
      assert.ok(P.CATALOGUE.some((e) => e.name === name), name);
      assert.ok(!['ReadItAll', 'NoTelemetry'].includes(name), name);
    }
  }
  assert.ok(!P.suggest('light').some((p) => p.name === 'SmoothDiscord'));
});
