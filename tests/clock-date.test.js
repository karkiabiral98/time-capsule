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

check('December 18, 2026 formats as 2026/12/18', () => {
  assert.strictEqual(formatClockDate(new Date(2026, 11, 18)), '2026/12/18');
});

check('January 5, 2027 zero-pads the month and day', () => {
  assert.strictEqual(formatClockDate(new Date(2027, 0, 5)), '2027/01/05');
});

check('December 31, 2026 near midnight keeps the full year', () => {
  assert.strictEqual(formatClockDate(new Date(2026, 11, 31, 23, 59, 59)), '2026/12/31');
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
