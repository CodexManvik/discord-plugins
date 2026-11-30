const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../MediaViewer.plugin.js');

test('a preview link becomes the original', () => {
  assert.equal(P.fullSize('https://media.discordapp.net/attachments/1/2/a.png?ex=1&is=2&hm=3&width=400&height=300'), 'https://cdn.discordapp.com/attachments/1/2/a.png?ex=1&is=2&hm=3');
  assert.equal(P.fullSize('https://cdn.discordapp.com/avatars/1/x.webp?size=80'), 'https://cdn.discordapp.com/avatars/1/x.webp?size=4096');
  assert.equal(P.fullSize('data:image/png;base64,xx'), '');
});

test('saved names cannot leave Downloads', () => {
  assert.equal(P.fileName('https://cdn.discordapp.com/attachments/1/2/..%2F..%5Cevil.png'), '_.._evil.png');
  assert.equal(P.fileName('https://example.com/noextension'), 'picture.png');
});
