/* ============================================================
   TIME CAPSULE — pure-logic tests for lib/arrival.js
     node tests/arrival.test.js
   These cover the recipient-side arrival math: the server-anchored
   countdown, its "412 d 06:21:09" formatting, the photo guard, and
   the "delivered after N days" line. The countdown tick / retry
   behaviour that lives in the browser is a MANUAL CHECK.
   ============================================================ */
'use strict';
const assert = require('assert');
const arr = require('../lib/arrival.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

const DAY = 86400000;
const HOUR = 3600000;
const MIN = 60000;
const SEC = 1000;

console.log('arrivalState');

// unlockAt = T + 2 days, serverNow = T. Remaining at the moment of
// receipt (nowMs === receivedAtMs) is exactly 2 days.
check('arrivalState reports the full remaining window at receipt', () => {
  const T = Date.parse('2026-01-01T00:00:00.000Z');
  const st = arr.arrivalState({
    unlockAt: new Date(T + 2 * DAY).toISOString(),
    serverNow: new Date(T).toISOString(),
    receivedAtMs: T,
    nowMs: T,
  });
  assert.strictEqual(st.msRemaining, 2 * DAY);
  assert.strictEqual(st.due, false);
});

// Ten minutes of watching must be subtracted from the window.
check('arrivalState subtracts the time the visitor has already watched', () => {
  const T = Date.parse('2026-01-01T00:00:00.000Z');
  const st = arr.arrivalState({
    unlockAt: new Date(T + 1 * DAY).toISOString(),
    serverNow: new Date(T).toISOString(),
    receivedAtMs: T,
    nowMs: T + 10 * MIN,
  });
  assert.strictEqual(st.msRemaining, DAY - 10 * MIN);
  assert.strictEqual(st.due, false);
});

// Boundary: exactly 0 ms remaining is due.
check('arrivalState: exactly 0 ms remaining is due', () => {
  const T = Date.parse('2026-01-01T00:00:00.000Z');
  const st = arr.arrivalState({
    unlockAt: new Date(T + 5 * MIN).toISOString(),
    serverNow: new Date(T).toISOString(),
    receivedAtMs: T,
    nowMs: T + 5 * MIN,
  });
  assert.strictEqual(st.msRemaining, 0);
  assert.strictEqual(st.due, true);
});

// After the unlock moment, remaining is negative and due.
check('arrivalState: past the unlock moment is due and negative', () => {
  const T = Date.parse('2026-01-01T00:00:00.000Z');
  const st = arr.arrivalState({
    unlockAt: new Date(T + 5 * MIN).toISOString(),
    serverNow: new Date(T).toISOString(),
    receivedAtMs: T,
    nowMs: T + 6 * MIN,
  });
  assert.ok(st.msRemaining < 0);
  assert.strictEqual(st.due, true);
});

// A letter the server has already released is due even with time to run.
check('arrivalState: a past unlock date is due', () => {
  const T = Date.parse('2026-01-01T00:00:00.000Z');
  const st = arr.arrivalState({
    unlockAt: new Date(T - DAY).toISOString(),
    serverNow: new Date(T).toISOString(),
    receivedAtMs: T,
    nowMs: T,
  });
  assert.strictEqual(st.due, true);
});

console.log('formatChronometer');

check('formatChronometer shows days when at least one full day remains', () => {
  // 412 d 06:21:09
  const ms = 412 * DAY + 6 * HOUR + 21 * MIN + 9 * SEC;
  assert.strictEqual(arr.formatChronometer(ms), '412 d 06:21:09');
});

check('formatChronometer omits the days part under one day', () => {
  const ms = 6 * HOUR + 21 * MIN + 9 * SEC;
  assert.strictEqual(arr.formatChronometer(ms), '06:21:09');
});

check('formatChronometer: exactly one day is "1 d 00:00:00"', () => {
  assert.strictEqual(arr.formatChronometer(DAY), '1 d 00:00:00');
});

check('formatChronometer: just under a day has no days part', () => {
  assert.strictEqual(arr.formatChronometer(DAY - 1000), '23:59:59');
});

check('formatChronometer: exactly 0 ms is "00:00:00"', () => {
  assert.strictEqual(arr.formatChronometer(0), '00:00:00');
});

check('formatChronometer: exactly 59 s is "00:00:59"', () => {
  assert.strictEqual(arr.formatChronometer(59 * SEC), '00:00:59');
});

check('formatChronometer clamps negative values to zero', () => {
  assert.strictEqual(arr.formatChronometer(-5000), '00:00:00');
});

check('formatChronometer clamps non-finite values to zero', () => {
  assert.strictEqual(arr.formatChronometer(NaN), '00:00:00');
});

console.log('safePhotoSrc');

// A realistic-looking valid data URL.
check('safePhotoSrc accepts a small png/jpeg/webp data URL', () => {
  ['png', 'jpeg', 'webp'].forEach(function (type) {
    const s = 'data:image/' + type + ';base64,' + 'QUJD'.repeat(10);
    assert.strictEqual(arr.safePhotoSrc(s), s);
  });
});

check('safePhotoSrc rejects a javascript: URL', () => {
  assert.strictEqual(arr.safePhotoSrc('javascript:alert(1)'), null);
});

check('safePhotoSrc rejects a data:text/html payload', () => {
  assert.strictEqual(arr.safePhotoSrc('data:text/html;base64,PEI+'), null);
});

check('safePhotoSrc rejects a data:image/svg+xml payload', () => {
  assert.strictEqual(arr.safePhotoSrc('data:image/svg+xml;base64,PElQTEk+'), null);
});

check('safePhotoSrc rejects an empty string', () => {
  assert.strictEqual(arr.safePhotoSrc(''), null);
});

check('safePhotoSrc rejects non-strings', () => {
  assert.strictEqual(arr.safePhotoSrc(null), null);
  assert.strictEqual(arr.safePhotoSrc(42), null);
  assert.strictEqual(arr.safePhotoSrc({}), null);
});

check('safePhotoSrc rejects a photo over the 1,000,000-char cap', () => {
  // 'A'.repeat is base64, so the pattern matches; only the length fails.
  const tooBig = 'data:image/png;base64,' + 'A'.repeat(1000000);
  assert.strictEqual(arr.safePhotoSrc(tooBig), null);
});

check('safePhotoSrc accepts a photo just at the cap', () => {
  // 21 chars of prefix + 999,979 = 1,000,000 total.
  const prefix = 'data:image/png;base64,'; // 22 chars
  const ok = prefix + 'A'.repeat(1000000 - prefix.length);
  assert.strictEqual(ok.length, 1000000);
  assert.strictEqual(arr.safePhotoSrc(ok), ok);
});

check('safePhotoSrc rejects a base64 body with a stray character', () => {
  assert.strictEqual(arr.safePhotoSrc('data:image/png;base64,abc%def'), null);
});

console.log('deliveredDays');

check('deliveredDays counts whole days between writing and now', () => {
  const written = '2026-01-01T00:00:00.000Z';
  const now = Date.parse(written) + 3 * DAY + 5 * HOUR;
  assert.strictEqual(arr.deliveredDays(written, now), 3);
});

check('deliveredDays floors a partial day', () => {
  const written = '2026-01-01T00:00:00.000Z';
  const now = Date.parse(written) + 2 * DAY + 23 * HOUR + 59 * MIN;
  assert.strictEqual(arr.deliveredDays(written, now), 2);
});

check('deliveredDays is 0 on the very day of writing', () => {
  const written = '2026-01-01T00:00:00.000Z';
  assert.strictEqual(arr.deliveredDays(written, Date.parse(written)), 0);
});

check('deliveredDays is 1 just past one full day', () => {
  const written = '2026-01-01T00:00:00.000Z';
  assert.strictEqual(arr.deliveredDays(written, Date.parse(written) + DAY + 1), 1);
});

check('deliveredDays never goes negative for a later writtenAt', () => {
  const written = '2026-01-01T00:00:00.000Z';
  const earlier = Date.parse(written) - 5 * DAY;
  assert.strictEqual(arr.deliveredDays(written, earlier), 0);
});

check('deliveredDays tolerates a bad writtenAt as 0', () => {
  assert.strictEqual(arr.deliveredDays('not-a-date', 0), 0);
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
