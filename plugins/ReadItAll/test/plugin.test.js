const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../ReadItAll.plugin.js');

test('only unread channels with a message are marked, each once', () => {
  const out = P.unreadList(['a', 'b', 'a', 'c'], (id) => id !== 'b', (id) => (id === 'c' ? null : `m-${id}`));
  assert.deepEqual(out, [{ channelId: 'a', messageId: 'm-a', readStateType: 0 }]);
});

test('direct messages are left out unless switched on', () => {
  const stores = { GuildStore: { getGuilds: () => ({ g: {} }) }, GuildChannelStore: { getChannels: () => ({ SELECTABLE: [{ channel: { id: 'server' } }] }) }, PrivateChannelSortStore: { getPrivateChannelIds: () => ['dm'] } };
  let dms;
  global.BdApi = { Webpack: { getStore: (n) => stores[n] }, Data: { load: () => dms } };
  const plugin = new P({ name: 'ReadItAll' });
  assert.deepEqual(plugin.channels(), ['server']);
  dms = true;
  assert.deepEqual(plugin.channels(), ['server', 'dm']);
  delete global.BdApi;
});
