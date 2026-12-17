/* ============================================================
   TIME CAPSULE — clockAngles tests (run with Node, no packages)
     node tests/clock-angles.test.js
   The four required reference cases. All dates are built with the
   LOCAL constructor so the math is checked against local clock
   semantics (not Asia/Kathmandu).
   ============================================================ */
'use strict';
const assert = require('assert');
const { clockAngles } = require('../js/dial-svg.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

function near(actual, expected, eps) {
  assert.ok(
    Math.abs(actual - expected) < (eps === undefined ? 1e-6 : eps),
    'expected ' + expected + ', got ' + actual
  );
}

console.log('clock angles');

// 12:00:00 -> every hand is at 12 o'clock, i.e. 0 degrees.
check('12:00:00 -> all hands 0', () => {
  const a = clockAngles(new Date(2026, 11, 17, 12, 0, 0));
  near(a.hour, 0);
  near(a.minute, 0);
  near(a.second, 0);
});

// 3:00:00 -> hour hand points at 3 (90 deg), minute and second at 12.
check('3:00:00 -> hour 90', () => {
  const a = clockAngles(new Date(2026, 11, 17, 3, 0, 0));
  near(a.hour, 90);
  near(a.minute, 0);
  near(a.second, 0);
});

// 6:30:30 -> the canonical mixed case (matches the brief's numbers).
check('6:30:30 -> hour 195.25, minute 183, second 180', () => {
  const a = clockAngles(new Date(2026, 11, 17, 6, 30, 30));
  near(a.hour, 195.25, 1e-9);
  near(a.minute, 183, 1e-9);
  near(a.second, 180, 1e-9);
});

// 11:59:59 -> just before the top of the hour; all hands near (but not at) 360.
check('11:59:59 -> hands just under the full sweep', () => {
  const a = clockAngles(new Date(2026, 11, 17, 11, 59, 59));
  near(a.second, 354, 1e-9);
  // minute = (59 + 59/60) * 6 = 359.9
  near(a.minute, 359.9, 1e-6);
  // hour = ((11) + 59/60 + 59/3600) * 30 = 359.9916...
  near(a.hour, 359.9916667, 1e-4);
  // Sanity: nothing has wrapped past the top of the dial.
  assert.ok(a.hour < 360 && a.minute < 360 && a.second < 360, 'no hand has wrapped');
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
