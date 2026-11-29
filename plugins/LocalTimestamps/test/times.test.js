const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../LocalTimestamps.plugin.js');

const read = (text) => P.findTimes(text).map((t) => [t.hour, t.minute, t.offset]);

test('times with a zone are found, written the ways people write them', () => {
  assert.deepEqual(read('stream at 8pm EST'), [[20, 0, -300]]);
  assert.deepEqual(read('stream at 8 PM est'), [[20, 0, -300]]);
  assert.deepEqual(read('meeting 20:00 UTC'), [[20, 0, 0]]);
  assert.deepEqual(read('call at 3:30 PM PST then 9am GMT+5:30'), [[15, 30, -480], [9, 0, 330]]);
  assert.deepEqual(read('10.30pm IST'), [[22, 30, 330]], 'IST is read as India');
  assert.deepEqual(read('12am PST and 12pm PST'), [[0, 0, -480], [12, 0, -480]]);
  assert.deepEqual(read('15:45 CEST'), [[15, 45, 120]]);
});

test('things that only look like times are left alone', () => {
  assert.deepEqual(read('5 EST'), [], 'a bare number needs am/pm or minutes');
  assert.deepEqual(read('25:00 UTC'), []);
  assert.deepEqual(read('13pm EST'), []);
  assert.deepEqual(read('costs 12.50 USD'), []);
  assert.deepEqual(read('JESTER at noon'), []);
});

test('a time is read on the day the message was sent, in its own zone', () => {
  const ref = new Date('2026-11-30T12:00:00Z');
  assert.equal(P.moment({ hour: 20, minute: 0, offset: -300 }, ref).toISOString(), '2026-12-01T01:00:00.000Z');
  assert.equal(P.moment({ hour: 9, minute: 30, offset: 330 }, ref).toISOString(), '2026-11-30T04:00:00.000Z');
  // late in the evening UTC it is already the next day in Tokyo
  assert.equal(P.moment({ hour: 8, minute: 0, offset: 540 }, new Date('2026-11-30T20:00:00Z')).toISOString(), '2026-11-30T23:00:00.000Z');
});

test('the badge shows the weekday only when the time falls on another day than the message', () => {
  const ref = new Date(2026, 10, 30, 12, 0);
  assert.doesNotMatch(P.localLabel(new Date(2026, 10, 30, 18, 0), ref, 'en-GB'), /Mon|Tue|Sun/);
  assert.match(P.localLabel(new Date(2026, 11, 1, 6, 30), ref, 'en-GB'), /^Tue /);
});
