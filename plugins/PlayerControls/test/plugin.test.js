const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../PlayerControls.plugin.js');

test('the speed button cycles and comes back', () => {
  let s = 1;
  const seen = [];
  for (let i = 0; i < 6; i += 1) seen.push((s = P.nextSpeed(s)));
  assert.deepEqual(seen, [1.25, 1.5, 2, 0.5, 0.75, 1]);
});
