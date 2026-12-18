/* ============================================================
   TIME CAPSULE — clock date tests (run with Node, no packages)
     node tests/clock-date.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { formatClockDate } = require('../js/dial-svg.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('clock date');

check('December 18, 2026 formats as 12/18/2026', () => {
  assert.strictEqual(formatClockDate(new Date(2026, 11, 18)), '12/18/2026');
});

check('January 5, 2027 zero-pads the month and day', () => {
  assert.strictEqual(formatClockDate(new Date(2027, 0, 5)), '01/05/2027');
});

check('December 31, 2026 near midnight keeps the full year', () => {
  assert.strictEqual(formatClockDate(new Date(2026, 11, 31, 23, 59, 59)), '12/31/2026');
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
