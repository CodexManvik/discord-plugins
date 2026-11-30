const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../FolderPictures.plugin.js');

test('only pictures are listed, narrowed by the search', () => {
  assert.deepEqual(P.pictures(['b.JPG', 'a.gif', 'notes.txt', 'evil.png.exe']), ['a.gif', 'b.JPG']);
  assert.deepEqual(P.pictures(['happy.png', 'sad.png'], ' HAP '), ['happy.png']);
});
