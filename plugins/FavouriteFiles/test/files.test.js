const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../FavouriteFiles.plugin.js');

test('a sound clip is told from other files by its name', () => {
  assert.equal(P.fileType('voice-message.ogg'), 'audio');
  assert.equal(P.fileType('Song.MP3?ex=1'), 'audio');
  assert.equal(P.fileType('notes.txt'), 'file');
  assert.equal(P.fileType(''), 'file');
});

test('sizes read the way Discord shows them, and each file gets a fitting icon', () => {
  assert.equal(P.sizeText(0), '');
  assert.equal(P.sizeText(512), '512 B');
  assert.equal(P.sizeText(1536), '1.5 KB');
  assert.equal(P.sizeText(5 * 1024 * 1024), '5.0 MB');
  assert.equal(P.sizeText(' 12.3 KB '), '12.3 KB', 'the text Discord shows is kept as it is');
  assert.equal(P.fileIcon('a.mp3', 'audio'), '🎵');
  assert.equal(P.fileIcon('pack.zip', 'file'), '🗜️');
  assert.equal(P.fileIcon('paper.pdf', 'file'), '📕');
  assert.equal(P.fileIcon('thing.xyz', 'file'), '📎');
});

test('the plugin loads, with what BetterDiscord needs', () => {
  assert.equal(typeof P, 'function');
  for (const m of ['start', 'stop', 'getSettingsPanel']) assert.equal(typeof P.prototype[m], 'function', m);
});
