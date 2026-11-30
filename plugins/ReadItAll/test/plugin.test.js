const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../ReadItAll.plugin.js');

test('only unread channels with a message are marked, each once', () => {
  const out = P.unreadList(['a', 'b', 'a', 'c'], (id) => id !== 'b', (id) => (id === 'c' ? null : `m-${id}`));
  assert.deepEqual(out, [{ channelId: 'a', messageId: 'm-a', readStateType: 0 }]);
});
