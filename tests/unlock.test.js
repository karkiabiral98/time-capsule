/* ============================================================
   TIME CAPSULE — unlock date tests (run with Node, no packages)
     node tests/unlock.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { dateToUnlockIso } = require('../lib/unlock.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('unlock date');

check('dateToUnlockIso("2027-03-03") -> "2027-03-02T18:15:00.000Z"', function () {
  var result = dateToUnlockIso('2027-03-03');
  assert.strictEqual(result, '2027-03-02T18:15:00.000Z');
});

check('dateToUnlockIso rejects bad format', function () {
  try { dateToUnlockIso('not-a-date'); assert.fail('must throw'); }
  catch (e) { assert.ok(e.message.includes('Invalid date format')); }
});

check('dateToUnlockIso rejects garbage', function () {
  try { dateToUnlockIso('2027-13-45'); assert.fail('must throw'); }
  catch (e) { assert.ok(e.message.includes('Invalid date')); }
});

check('dateToUnlockIso YYYY/MM/DD format', function () {
  var result = dateToUnlockIso('2027/03/03');
  assert.strictEqual(result, '2027-03-02T18:15:00.000Z');
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
if (passed < 4) process.exit(1);