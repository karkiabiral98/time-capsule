/* ============================================================
   TIME CAPSULE — dial-years tests (run with Node, no packages)
     node tests/dial-years.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { dialYears, cssVars } = require('../js/dial-years.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('dial years');

check('dialYears with a fixed date returns that year and +5', () => {
  const now = new Date(2027, 3, 1); // Apr 1, 2027 (local fields are fine — we only read the year)
  const r = dialYears(now);
  assert.strictEqual(r.current, 2027);
  assert.strictEqual(r.plusFive, 2032);
});

check('dialYears with no argument uses the current year', () => {
  const r = dialYears();
  assert.strictEqual(r.current, new Date().getFullYear());
  assert.strictEqual(r.plusFive, r.current + 5);
});

check('dialYears with junk input falls back to the current year', () => {
  const r = dialYears('not a date');
  assert.strictEqual(r.current, new Date().getFullYear());
  assert.strictEqual(r.plusFive, r.current + 5);
});

check('cssVars returns string custom properties for the dial', () => {
  const v = cssVars(dialYears(new Date(2026, 0, 1)));
  assert.strictEqual(v['--year-current'], '2026');
  assert.strictEqual(v['--year-target'], '2031');
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
