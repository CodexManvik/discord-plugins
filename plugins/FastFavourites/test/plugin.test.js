// The plugin's pure parts (links, timing, categories, the dead-favourite rules), tested outside Discord: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../FastFavourites.plugin.js');

const HOUR = 3600e3;
const hex = (ms) => Math.floor(ms / 1000).toString(16);
const upload = (ex = hex(Date.now() + 24 * HOUR)) => `https://cdn.discordapp.com/attachments/1/2/cat.gif?ex=${ex}&is=abc&hm=def`;

test('the requested size follows the tile, in steps of 80, between 160 and 640', () => {
  assert.equal(P.sizeFor(200), 240);
  assert.equal(P.sizeFor(200, 2), 400);
  assert.equal(P.sizeFor(0), 240, 'unknown: a sensible default');
  assert.equal(P.sizeFor(50), 160);
  assert.equal(P.sizeFor(1000), 640);
});

test('a Discord upload becomes the link the picker asks for, keeping its signature', () => {
  const link = new URL(P.pickerLink(upload('6a0b1c2d')));
  assert.equal(link.hostname, 'media.discordapp.net');
  assert.equal(link.pathname, '/attachments/1/2/cat.gif');
  assert.equal(link.searchParams.get('format'), 'webp');
  assert.equal(link.searchParams.get('animated'), 'true');
  assert.equal(link.searchParams.get('ex'), '6a0b1c2d');
  assert.equal(new URL(P.pickerLink('https://cdn.discordapp.com/attachments/1/2/a.webp?ex=1')).searchParams.has('format'), false, 'a WebP is left as it is');
  assert.equal(P.pickerLink('https://media.tenor.com/x.gif'), '', 'not a Discord upload');
});

test('previews keep the GIF\'s shape and are never made larger', () => {
  const big = new URL(P.previewLink(upload(), 240, [480, 270]));
  assert.equal(big.searchParams.get('width'), '240');
  assert.equal(big.searchParams.get('height'), '135');
  const small = new URL(P.previewLink(upload(), 240, [200, 200]));
  assert.equal(small.searchParams.has('width'), false, 'already smaller: full size');
  assert.equal(new URL(P.previewLink(upload(), 240, null)).searchParams.has('width'), false, 'size unknown: full size');
});

test('a link\'s expiry is read from it, and the next check is a minute after the soonest one', () => {
  const now = Date.now();
  assert.equal(P.expired(upload(hex(now - HOUR)), now), true);
  assert.equal(P.expired(upload(hex(now + HOUR)), now), false);
  const wait = P.nextCheckIn([upload(hex(now + 2 * HOUR)), upload(hex(now + HOUR))], now);
  assert.ok(wait > HOUR && wait <= HOUR + 61_000, String(wait));
  assert.equal(P.nextCheckIn([upload(hex(now - HOUR))], now), 10 * 60_000, 'already run out: look again in 10 minutes');
  assert.equal(P.nextCheckIn([upload(hex(now + 48 * HOUR))], now), 6 * HOUR, 'never longer than 6 hours');
  assert.equal(P.nextCheckIn([], now), null);
});

test('favourites are listed newest first, and categories filter and toggle them', () => {
  const favs = P.listFavourites({
    'https://tenor.com/view/happy-dance-gif-123': { src: 'https://media.tenor.com/a.mp4', order: 1, format: 2 },
    [upload()]: { src: upload(), order: 2, width: 480, height: 270 }
  });
  assert.deepEqual(favs.map((f) => f.order), [2, 1]);
  assert.equal(favs[1].video, true);
  assert.equal(P.nameOf(favs[1]), 'happy dance');
  const key = P.keyOf(favs[0]);
  assert.equal(key, '/attachments/1/2/cat.gif', 'an upload is known by its file, which outlives its signature');
  let cats = [{ id: 'c1', name: 'Cats', items: [] }];
  cats = P.toggle(cats, 'c1', key);
  assert.deepEqual(P.filterFavourites(favs, cats, 'c1').map((f) => f.order), [2]);
  assert.deepEqual(P.filterFavourites(favs, cats, 'none').map((f) => f.order), [1]);
  assert.deepEqual(P.filterFavourites(favs, cats, 'all', 'dance').map((f) => f.order), [1]);
  assert.deepEqual(P.toggle(cats, 'c1', key)[0].items, [], 'ticking again takes it out');
  assert.equal(P.cleanName('   my   new   category  '), 'my new category');
  assert.equal(P.cleanName('x'.repeat(60)).length, 40);
});

test('a favourite counts as gone only on a clear answer; anything unclear never counts against it', () => {
  assert.equal(P.verdictFor({ status: 404 }), 'gone');
  assert.equal(P.verdictFor({ status: 200, type: 'text/html' }), 'gone');
  assert.equal(P.verdictFor({ status: 200, type: 'image/gif' }), 'fine');
  for (const unclear of [null, { status: 429 }, { status: 403 }, { status: 502 }]) assert.equal(P.verdictFor(unclear), 'unknown');
});

test('a favourite is removed only at its second strike, 12 hours or more after the first, and a run where most look gone is ignored', () => {
  const now = 100 * HOUR;
  assert.deepEqual(P.decideRemovals({}, ['a'], ['a', 'b'], now), { suspicious: false, remove: [], strikes: { a: now } });
  assert.deepEqual(P.decideRemovals({ a: now - 13 * HOUR }, ['a'], ['a', 'b'], now).remove, ['a']);
  assert.deepEqual(P.decideRemovals({ a: now - 2 * HOUR }, ['a'], ['a', 'b'], now).remove, [], 'too soon');
  assert.deepEqual(P.decideRemovals({ a: now - 13 * HOUR }, [], ['a'], now).strikes, {}, 'fine again: forgiven');
  const many = Array.from({ length: 30 }, (_, i) => `u${i}`);
  assert.equal(P.decideRemovals({}, many.slice(0, 16), many, now).suspicious, true);
});

test('the background work goes as hard as the connection allows', () => {
  assert.equal(P.speedFor(0), 'normal', 'nothing measured yet');
  assert.equal(P.speedFor(2), 'slow');
  assert.equal(P.speedFor(8), 'normal', 'about 1 MB/s');
  assert.equal(P.speedFor(100), 'fast');
  assert.equal(P.blend(0, 10), 10, 'the first measurement is taken as it is');
  assert.equal(P.blend(10, 20), 13, 'later ones move it a little at a time');
});

test('a Discord upload is only checked through a signed, unexpired link: without one Discord says 404 for a file that is there', () => {
  const now = Date.now();
  const path = 'https://cdn.discordapp.com/attachments/1/2/cat.gif';
  assert.equal(P.checkable(path, now), false, 'unsigned (an old favourite): never judged');
  assert.equal(P.checkable(`${path}?ex=${hex(now - HOUR)}&is=a&hm=b`, now), false, 'signature run out');
  assert.equal(P.checkable(`${path}?ex=${hex(now + HOUR)}&is=a&hm=b`, now), true);
  assert.equal(P.checkable(`${path}?ex=${hex(now + HOUR)}`, now), false, 'half a signature');
  assert.equal(P.checkable('https://media.tenor.com/abc/x.mp4', now), true, 'not an upload: its own link answers');
});

test('a removed favourite is put back as it was, or with a fresh link and its real size', () => {
  const gif = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0xe0, 0x01, 0x0e, 0x01]); // GIF89a, 480 x 270
  assert.deepEqual(P.gifSize(gif), [480, 270]);
  assert.deepEqual(P.gifSize(Uint8Array.from([1, 2, 3])), [0, 0]);
  const kept = { url: 'https://tenor.com/view/x', src: 'https://media.tenor.com/a.mp4', width: 498, height: 280, format: 2 };
  assert.deepEqual(P.restoreEntry(kept), { url: kept.url, src: kept.src, width: 498, height: 280, format: 2 });
  const old = { url: 'https://cdn.discordapp.com/attachments/1/2/cat.gif' };
  const fresh = `https://cdn.discordapp.com/attachments/1/2/cat.gif?ex=${hex(Date.now() + HOUR)}&is=a&hm=b`;
  assert.deepEqual(P.restoreEntry(old, fresh, [480, 270]), { url: old.url, src: fresh, width: 480, height: 270, format: 1 });
  assert.deepEqual(P.restoreEntry(old), { url: old.url, src: old.url, width: 320, height: 320, format: 1 }, 'nothing better known');
});

test('a video or picture seen in a chat keeps its original link: the upload itself, or the address behind Discord\'s image proxy', () => {
  const sig = `ex=${hex(Date.now() + HOUR)}&is=a&hm=b`;
  assert.equal(P.originalOf(`https://media.discordapp.net/attachments/1/2/pic.png?${sig}&width=400&height=300&format=webp`), `https://cdn.discordapp.com/attachments/1/2/pic.png?${sig}`);
  assert.equal(P.originalOf('https://images-ext-1.discordapp.net/external/AbC123/https/example.com/a/b.jpg'), 'https://example.com/a/b.jpg');
  assert.equal(P.originalOf('https://images-ext-1.discordapp.net/external/AbC123/%3Fwidth%3D620/https/example.com/c.png'), 'https://example.com/c.png?width=620');
  assert.equal(P.originalOf('https://example.com/x.mp4'), 'https://example.com/x.mp4');
});

test('a looping silent video is a GIF (Discord\'s own star saves those); other videos and still pictures can be starred', () => {
  assert.equal(P.mediaKind({ tag: 'VIDEO', src: 'https://cdn.discordapp.com/attachments/1/2/clip.mp4', loop: false, autoplay: false }), 'videos');
  assert.equal(P.mediaKind({ tag: 'VIDEO', src: 'https://media.tenor.com/x.mp4', loop: true, autoplay: true }), '');
  assert.equal(P.mediaKind({ tag: 'IMG', src: 'https://media.discordapp.net/attachments/1/2/pic.png?width=1' }), 'pictures');
  assert.equal(P.mediaKind({ tag: 'IMG', src: 'https://media.discordapp.net/attachments/1/2/funny.gif' }), '');
  assert.equal(P.mediaKind({ tag: 'IMG', src: 'not a link' }), '');
});

test('a saved video or picture gets a still from Discord\'s media server, in its own shape when known', () => {
  const sig = `ex=${hex(Date.now() + HOUR)}&is=a&hm=b`;
  const still = new URL(P.thumbLink(`https://cdn.discordapp.com/attachments/1/2/clip.mp4?${sig}`, 320, [1920, 1080]));
  assert.equal(still.hostname, 'media.discordapp.net');
  assert.equal(still.searchParams.get('format'), 'webp');
  assert.equal(still.searchParams.get('width'), '320');
  assert.equal(still.searchParams.get('height'), '180');
  assert.equal(new URL(P.thumbLink(`https://cdn.discordapp.com/attachments/1/2/clip.mp4?${sig}`, 320, null)).searchParams.get('height'), '320', 'shape unknown: square');
  assert.equal(P.thumbLink('https://cdn.discordapp.com/attachments/1/2/clip.mp4', 320, null), '', 'no signature: no still to ask for');
  const item = P.asItem({ url: 'https://x/y.mp4', name: 'clip', label: 'Funny one', addedAt: 5 }, 'videos');
  assert.deepEqual([item.name, item.order, item.video, item.kind], ['Funny one', 5, true, 'videos']);
});
