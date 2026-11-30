const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../SmoothDiscord.plugin.js');

test('the spring starts at 0, overshoots a little and ends exactly at 1', () => {
  const points = P.springEasing().slice('linear('.length, -1).split(', ').map(Number);
  assert.equal(points[0], 0);
  assert.equal(points.at(-1), 1);
  const peak = Math.max(...points);
  assert.ok(peak > 1 && peak < 1.1, String(peak));
});

test('only a message written just now counts as new', () => {
  const now = Date.UTC(2026, 10, 30);
  const id = (at) => `chat-messages-111111111111111111-${(BigInt(at - 1420070400000) << 22n).toString()}`;
  assert.equal(P.writtenAt(id(now)), now);
  assert.equal(P.isFresh(id(now - 2000), now), true);
  assert.equal(P.isFresh(id(now - 3_600_000), now), false, 'scrolling back moves nothing');
  assert.equal(P.isFresh('something-else', now), false);
});

test('pop-ups grow from the click, never from outside themselves', () => {
  const box = { left: 100, top: 100, width: 200, height: 300 };
  assert.equal(P.originIn(box, { x: 150, y: 120 }), '50px 20px');
  assert.equal(P.originIn(box, { x: 0, y: 999 }), '0px 300px');
});

test('windows, drop-downs and buttons are never animated (it stopped drop-downs opening)', () => {
  assert.doesNotMatch(P.motion(), /role="dialog"|role="button"|role="listbox"|userPopout|button/);
});
