const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../FavouriteCategories.plugin.js');

const gif = (url, more = {}) => ({ url, src: url, width: 480, height: 270, ...more });

test('a pack holds only links from places Discord loads media from', () => {
  for (const ok of ['https://cdn.discordapp.com/attachments/1/2/a.gif', 'https://tenor.com/view/x', 'https://media.giphy.com/media/a/giphy.gif']) assert.equal(P.safeLink(ok), true, ok);
  for (const bad of ['http://tenor.com/x', 'https://evil.example/a.gif', 'https://cdn.discordapp.com.evil.example/a', 'https://user@tenor.com/x', 'https://tenor.com:8443/x', 'javascript:alert(1)', 'file:///c:/x', '']) assert.equal(P.safeLink(bad), false, bad);
});

test('what is exported reads back the same, and says what to open it with first', () => {
  const { pack, skipped } = P.makePack('Reaction  GIFs', 'gifs', [gif('https://tenor.com/view/a', { video: true }), gif('https://evil.example/b.gif')]);
  assert.equal(skipped, 1);
  assert.equal(Object.keys(pack)[0], 'open_with');
  const back = P.readPack(JSON.stringify(pack));
  assert.equal(back.name, 'Reaction GIFs');
  assert.equal(back.items.length, 1);
  assert.equal(back.items[0].format, 2);
});

test('a file from a stranger is checked item by item', () => {
  assert.equal(P.readPack('not json'), null);
  assert.equal(P.readPack(JSON.stringify({ app: 'FavouritePack', format: 1, kind: 'gifs', items: [{ url: 'https://evil.example/a' }] })), null);
  assert.equal(P.readPack(JSON.stringify({ app: 'FavouritePack', format: 1, kind: '__proto__', items: [] })), null);
  assert.equal(P.readPack('x'.repeat(2 * 1024 * 1024)), null);
  const many = P.readPack(JSON.stringify({ app: 'FavouritePack', format: 1, name: 'n', kind: 'gifs', items: [null, 5, { url: 'https://tenor.com/a', src: 'https://evil.example/t', extra: 'dropped' }, ...Array.from({ length: 600 }, (_, i) => ({ url: `https://tenor.com/${i}` }))] }));
  assert.ok(many.items.length <= 500);
  assert.equal(many.items[0].src, 'https://tenor.com/a', 'a bad preview link is not kept');
  assert.equal('extra' in many.items[0], false);
});

test('texts travel as text, and the same text is the same snippet', () => {
  const { pack } = P.makePack('Lines', 'snippets', [{ text: '  hello there  ' }, { text: '' }]);
  assert.deepEqual(pack.items, [{ text: 'hello there', name: 'hello there' }]);
  assert.equal(P.snippetUrl('hello there'), P.snippetUrl('hello there'));
  assert.notEqual(P.snippetUrl('a'), P.snippetUrl('b'));
});

test('file names are safe', () => {
  assert.equal(P.packFileName('../..\My <cats>: 2'), 'My-cats-2.favpack.json');
  assert.equal(P.packFileName('***'), 'pack.favpack.json');
});
