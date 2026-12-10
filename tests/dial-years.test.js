/* ============================================================
   TIME CAPSULE — dial-years tests (run with Node, no packages)
     node tests/dial-years.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { dialYears, cssVars, dialNumeralPositions } = require('../js/dial-years.js');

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

check('dialNumeralPositions returns all 12 points exactly r from the center', () => {
  const cx = 200, cy = 200, r = 120;
  const pts = dialNumeralPositions(cx, cy, r);
  assert.strictEqual(pts.length, 12);
  const TOL = 1e-9;
  pts.forEach(p => {
    const d = Math.sqrt((p.x - cx) ** 2 + (p.y - cy) ** 2);
    assert.ok(Math.abs(d - r) < TOL, `distance ${d} not within ${TOL} of ${r}`);
  });
});

check('dialNumeralPositions: XII top, III right, VI bottom, IX left', () => {
  const cx = 0, cy = 0, r = 100;
  const pts = dialNumeralPositions(cx, cy, r);
  assert.deepStrictEqual(pts[0], { label: 'XII', hour: 12, x: 0, y: -100 });
  assert.strictEqual(pts[3].label, 'III');
  assert.ok(Math.abs(pts[3].x - r) < 1e-9 && Math.abs(pts[3].y - 0) < 1e-9);
  assert.strictEqual(pts[6].label, 'VI');
  assert.ok(Math.abs(pts[6].y - r) < 1e-9 && Math.abs(pts[6].x - 0) < 1e-9);
  assert.strictEqual(pts[9].label, 'IX');
  assert.ok(Math.abs(pts[9].x + r) < 1e-9 && Math.abs(pts[9].y - 0) < 1e-9);
});

check('dialNumeralPositions: labels in clockwise order starting at XII', () => {
  const pts = dialNumeralPositions(0, 0, 50);
  const labels = pts.map(p => p.label);
  assert.deepStrictEqual(labels, ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']);
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
