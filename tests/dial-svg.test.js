/* ============================================================
   TIME CAPSULE — dial-svg tests (run with Node, no packages)
     node tests/dial-svg.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { generateTicksSVG, generateNumeralsSVG, formatClockDate } = require('../js/dial-svg.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('dial svg');

check('formatClockDate writes ASCII digits and slashes only (no en dash or arrow)', () => {
  // The date text sits inside the SVG and is rendered with the self-hosted
  // fonts. An en dash (U+2013) or right arrow (U+2192) can land outside the
  // latin subset and render as a missing-glyph box. Keep it plain.
  const s = formatClockDate(new Date(2026, 11, 18));
  assert.strictEqual(s, '12/18/2026');
  assert.ok(!s.includes('–'), 'date must not use an en dash');
  assert.ok(!s.includes('→'), 'date must not use a right arrow');
});

check('formatClockDate uses local getters and pads month and day', () => {
  assert.strictEqual(formatClockDate(new Date(2027, 0, 5)), '01/05/2027');
  assert.strictEqual(formatClockDate(new Date(2026, 11, 31, 23, 59, 59)), '12/31/2026');
});

check('generateTicksSVG emits 60 ticks, 12 of them long', () => {
  const out = generateTicksSVG();
  const ticks = out.split('\n').filter(l => l.length);
  assert.strictEqual(ticks.length, 60);
  assert.strictEqual(ticks.filter(l => l.includes('dial-tick-long')).length, 12);
});

check('generateNumeralsSVG returns empty in Node (no global dialYears)', () => {
  // Without TimeCapsuleDialYears the generator must not throw and yields ''.
  assert.strictEqual(generateNumeralsSVG(), '');
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
