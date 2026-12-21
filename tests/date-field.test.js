/* ============================================================
   TIME CAPSULE — date field tests (run with Node, no packages)
     node tests/date-field.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { formatTyping, parseYmd, toIso, fromIso, normalizeFinal } = require('../js/date-field.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('date field');

/* formatTyping — auto-inserted slashes as digits are typed */
check('formatTyping: no slashes while typing the year', () => {
  assert.strictEqual(formatTyping('2027'), '2027');
});

check('formatTyping: first slash appears after 5 digits', () => {
  assert.strictEqual(formatTyping('20270'), '2027/0');
});

check('formatTyping: complete date gets both slashes', () => {
  assert.strictEqual(formatTyping('20270120'), '2027/01/20');
});

check('formatTyping: partial dates keep their position', () => {
  assert.strictEqual(formatTyping('202701'), '2027/01');
  assert.strictEqual(formatTyping('2027012'), '2027/01/2');
});

check('formatTyping: non-digits are stripped', () => {
  assert.strictEqual(formatTyping('abcd'), '');
  assert.strictEqual(formatTyping('20/27'), '2027');
  assert.strictEqual(formatTyping(''), '');
});

check('formatTyping: pasted ISO date is normalised to slash form', () => {
  assert.strictEqual(formatTyping('2027-01-20'), '2027/01/20');
  assert.strictEqual(formatTyping('2027/1/20'), '2027/01/20');
});

/* parseYmd — strict: real calendar dates only */
check('parseYmd: 2028/02/29 valid (leap year)', () => {
  assert.deepStrictEqual(parseYmd('2028/02/29'), { y: 2028, m: 2, d: 29 });
});

check('parseYmd: 2027/02/29 invalid (not a leap year)', () => {
  assert.strictEqual(parseYmd('2027/02/29'), null);
});

check('parseYmd: 2027/02/30 invalid', () => {
  assert.strictEqual(parseYmd('2027/02/30'), null);
});

check('parseYmd: 2027/13/01 invalid (month 13)', () => {
  assert.strictEqual(parseYmd('2027/13/01'), null);
});

check('parseYmd: 2027/00/10 invalid (month 0)', () => {
  assert.strictEqual(parseYmd('2027/00/10'), null);
});

check('parseYmd: garbage and incomplete input is null', () => {
  assert.strictEqual(parseYmd('hello'), null);
  assert.strictEqual(parseYmd('2027/01'), null);
  assert.strictEqual(parseYmd('2027/01/'), null);
  assert.strictEqual(parseYmd('20270120'), null);
  assert.strictEqual(parseYmd(''), null);
  assert.strictEqual(parseYmd(null), null);
  assert.strictEqual(parseYmd(undefined), null);
  assert.strictEqual(parseYmd(20270120), null);
});

check('parseYmd: 2000/02/29 valid (century leap year), 1900/02/29 invalid', () => {
  assert.deepStrictEqual(parseYmd('2000/02/29'), { y: 2000, m: 2, d: 29 });
  assert.strictEqual(parseYmd('1900/02/29'), null);
});

check('parseYmd: non-zero-padded input parses', () => {
  assert.deepStrictEqual(parseYmd('2027/1/5'), { y: 2027, m: 1, d: 5 });
});

check('parseYmd: accepts both / and - separators', () => {
  assert.deepStrictEqual(parseYmd('2027-01-20'), { y: 2027, m: 1, d: 20 });
});

/* toIso / fromIso — round trip with the canonical "YYYY-MM-DD" */
check('toIso: parts to zero-padded ISO', () => {
  assert.strictEqual(toIso({ y: 2027, m: 1, d: 20 }), '2027-01-20');
  assert.strictEqual(toIso({ y: 2028, m: 2, d: 29 }), '2028-02-29');
});

check('toIso: rejects invalid parts', () => {
  assert.strictEqual(toIso({ y: 2027, m: 13, d: 1 }), null);
  assert.strictEqual(toIso({ y: 2027, m: 2, d: 30 }), null);
  assert.strictEqual(toIso({ y: 2027, m: 1, d: 0 }), null);
  assert.strictEqual(toIso({ y: 2027, m: 1.5, d: 1 }), null);
  assert.strictEqual(toIso(null), null);
  assert.strictEqual(toIso({ m: 1, d: 1 }), null);
});

check('fromIso: ISO string to parts, strict', () => {
  assert.deepStrictEqual(fromIso('2027-01-20'), { y: 2027, m: 1, d: 20 });
  assert.deepStrictEqual(fromIso('2028-02-29'), { y: 2028, m: 2, d: 29 });
  assert.strictEqual(fromIso('2027-02-30'), null);
  assert.strictEqual(fromIso('2027-1-20'), null); // must be zero-padded
  assert.strictEqual(fromIso('2027/01/20'), null); // slash form is not ISO
  assert.strictEqual(fromIso(''), null);
  assert.strictEqual(fromIso(null), null);
});

check('toIso/fromIso round trip', () => {
  assert.deepStrictEqual(fromIso(toIso({ y: 2027, m: 3, d: 4 })), { y: 2027, m: 3, d: 4 });
  assert.deepStrictEqual(fromIso(toIso({ y: 2028, m: 2, d: 29 })), { y: 2028, m: 2, d: 29 });
});

/* formatTyping — keystroke-safe: simulates typing one character at a
   time, applying formatTyping to the growing field value after each
   keystroke. The typed trailing digit must survive every pass. */

// Simulates a user typing `typed` into the field: after each appended
// character the handler runs formatTyping on the new field value.
function simulateTyping(typed) {
  let value = '';
  for (let i = 0; i < typed.length; i++) {
    const next = value + typed[i];
    value = formatTyping(next);
  }
  return value;
}

// Every string AND every prefix of it must be a fixed point of
// formatTyping: formatTyping(formatTyping(x)) === formatTyping(x).
function assertIdempotent(label, str) {
  let prefix = '';
  for (let i = 0; i < str.length; i++) {
    prefix += str[i];
    const once = formatTyping(prefix);
    assert.strictEqual(formatTyping(once), once,
      label + ': not idempotent for ' + JSON.stringify(prefix));
  }
}

check('typing digits only reaches 2027/01/20 (never truncates)', () => {
  assert.strictEqual(simulateTyping('20270120'), '2027/01/20');
});

check('typing slashes by hand reaches 2027/01/20 (the day 20 bug)', () => {
  assert.strictEqual(simulateTyping('2027/01/20'), '2027/01/20');
});

check('typing with dashes by hand normalises to 2027/01/20', () => {
  assert.strictEqual(simulateTyping('2027-01-20'), '2027/01/20');
});

check('a single-digit month pads only after the slash is typed', () => {
  assert.strictEqual(simulateTyping('2027/1/20'), '2027/01/20');
  assert.strictEqual(simulateTyping('2027/1/5'), '2027/01/5'); // no pad yet — day still open
});

check('the last (day) segment is never padded while typing', () => {
  assert.strictEqual(formatTyping('2027/01/2'), '2027/01/2');
  assert.strictEqual(formatTyping('2027/01/20'), '2027/01/20');
});

check('idempotent on the typed strings and all their prefixes', () => {
  ['20270120', '2027/01/20', '2027-01-20', '2027/1/20', '2028/02/29'].forEach(assertIdempotent);
});

check('a leap day types through untouched', () => {
  assert.strictEqual(simulateTyping('2028/02/29'), '2028/02/29');
});

/* normalizeFinal — pads the last segment, used on blur and full-date paste */
check('normalizeFinal pads a 1-digit day (blur)', () => {
  assert.strictEqual(normalizeFinal('2027/1/5'), '2027/01/05');
});

check('normalizeFinal normalises pasted ISO form', () => {
  assert.strictEqual(normalizeFinal('2027-01-20'), '2027/01/20');
});

check('normalizeFinal leaves complete dates and incomplete input alone', () => {
  assert.strictEqual(normalizeFinal('2027/01/20'), '2027/01/20');
  assert.strictEqual(normalizeFinal('2027/01/'), '2027/01/');
  assert.strictEqual(normalizeFinal('2027'), '2027');
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
