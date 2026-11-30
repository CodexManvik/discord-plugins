const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../FavouriteSnippets.plugin.js');
const { snippetUrl } = require('../../FavouriteCategories/FavouriteCategories.plugin.js');

test('a snippet is trimmed, capped and addressed by its text', () => {
  assert.equal(P.snippet('   '), null);
  const s = P.snippet('  gg\nwp  ');
  assert.equal(s.text, 'gg\nwp');
  assert.equal(s.name, 'gg wp');
  assert.equal(P.snippet('x'.repeat(5000)).text.length, 2000);
});

test('a text added from a pack has the same address as one saved by hand', () => {
  for (const text of ['hello', 'héllo 👋', 'a\nb']) assert.equal(snippetUrl(text), P.snippet(text).url);
});
