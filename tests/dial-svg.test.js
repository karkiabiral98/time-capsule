/* ============================================================
   TIME CAPSULE — dial-svg tests (run with Node, no packages)
     node tests/dial-svg.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { generateTicksSVG, generateNumeralsSVG, yearCaption } = require('../js/dial-svg.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('dial svg');

check('yearCaption joins the two years with an en dash (U+2013), not an arrow', () => {
  const s = yearCaption(2026, 2031);
  assert.strictEqual(s, '2026–2031');
  // Bug #3: a right arrow (U+2192) is outside the self-hosted fonts' latin
  // subset and can render as a missing-glyph box (tofu). The caption must not
  // contain it.
  assert.ok(!s.includes('→'), 'caption must not use a right arrow');
  // It must be the en dash, exactly one, at the join.
  assert.strictEqual(s.length, 9, '2026 (4) + en dash (1) + 2031 (4)');
});

check('yearCaption stringifies numbers (guards against Number input)', () => {
  assert.strictEqual(yearCaption('2026', '2031'), '2026–2031');
  assert.strictEqual(yearCaption(2026, 2031), '2026–2031');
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
