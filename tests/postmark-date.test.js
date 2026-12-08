/* ============================================================
   TIME CAPSULE — postmark date tests (run with Node, no packages)
     node tests/postmark-date.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { formatPostmarkDate } = require('../js/postmark-date.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('postmark date');

/* Fixed date near midnight UTC (2026-12-08T00:00:00Z)
   Asia/Kathmandu is UTC+5:45, so local time is 2026-12-08 05:45.
   The date part in Kathmandu is still Dec 8, 2026. */
check('formatPostmarkDate returns Dec 8, 2026 near midnight UTC in Kathmandu', () => {
  // Override Date constructor for deterministic test
  const RealDate = global.Date;
  global.Date = class extends RealDate {
    constructor(...args) {
      if (args.length === 0) {
        return new RealDate('2026-12-08T00:00:00.000Z');
      }
      return new RealDate(...args);
    }
  };

  try {
    const result = formatPostmarkDate();
    // Expected format: "Dec 8, 2026" (month short, day numeric, year numeric) — no weekday
    assert.strictEqual(result, 'Dec 8, 2026');
  } finally {
    global.Date = RealDate;
  }
});

/* Asia/Kolkata is UTC+5:30, Asia/Kathmandu is UTC+5:45 — a 15 minute difference.
   At 2026-12-07T18:15:00Z, Kathmandu is Dec 8 (00:00), but Kolkata is still Dec 7 (23:45).
   This test ensures we use Asia/Kathmandu, NOT Asia/Kolkata. */
check('formatPostmarkDate uses Asia/Kathmandu (not Asia/Kolkata) at the day boundary', () => {
  const RealDate = global.Date;
  global.Date = class extends RealDate {
    constructor(...args) {
      if (args.length === 0) {
        // 2026-12-07T18:15:00Z = Dec 8 00:00 in Kathmandu (+5:45), but Dec 7 23:45 in Kolkata (+5:30)
        return new RealDate('2026-12-07T18:15:00.000Z');
      }
      return new RealDate(...args);
    }
  };

  try {
    const result = formatPostmarkDate();
    // If Asia/Kolkata were used, this would be "Dec 7, 2026" — wrong.
    // Correct output with Asia/Kathmandu is "Dec 8, 2026"
    assert.strictEqual(result, 'Dec 8, 2026');
  } finally {
    global.Date = RealDate;
  }
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));