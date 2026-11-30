const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../ReplyReminder.plugin.js');

const H = 60 * 60_000;
const msg = (channel, mine, at, id = `${channel}-${at}`) => ({ channel, mine, at, id });

test('they wrote last and long enough ago: waiting; once you answer it is not', () => {
  let s = P.noteMessage({}, msg('a', false, 0));
  assert.deepEqual(P.waiting(s, H / 2, H), []);
  assert.deepEqual(P.waiting(s, 2 * H, H), [{ channel: 'a', at: 0 }]);
  s = P.noteMessage(s, msg('a', true, 3 * H));
  assert.deepEqual(P.waiting(s, 9 * H, H), []);
});

test('an older message seen later does not change whose turn it is', () => {
  const s = P.noteMessage({}, msg('a', true, 10 * H));
  assert.equal(P.noteMessage(s, msg('a', false, H)), s);
  assert.equal(P.noteMessage(s, msg('a', true, 10 * H)), s, 'the same message again changes nothing');
});

test('dismissed stays quiet until they write again', () => {
  let s = P.dismiss(P.noteMessage({}, msg('a', false, 0)), 'a');
  assert.deepEqual(P.waiting(s, 5 * H, H), []);
  assert.equal(P.noteMessage(s, msg('a', false, 0)), s, 'looking at it again keeps it dismissed');
  s = P.noteMessage(s, msg('a', false, 6 * H));
  assert.equal(P.waiting(s, 8 * H, H).length, 1);
});

test('very old conversations are forgotten', () => {
  const s = P.noteMessage({}, msg('a', false, 0));
  assert.deepEqual(P.prune(s, 61 * 24 * H), {});
  assert.equal(P.ago(90 * 60_000), '2 h');
});

test('the third time you open it without answering, the mark goes until they write again', () => {
  let s = P.noteMessage({}, msg('a', false, 0));
  s = P.noteOpen(P.noteOpen(s, 'a'), 'a');
  assert.equal(P.waiting(s, 2 * H, H).length, 1);
  assert.equal(P.noteMessage(s, msg('a', false, 0)), s, 'seeing the same message again keeps the count');
  s = P.noteOpen(s, 'a');
  assert.deepEqual(P.waiting(s, 2 * H, H), []);
  s = P.noteMessage(s, msg('a', false, 3 * H));
  assert.equal(P.waiting(s, 5 * H, H).length, 1);
});
