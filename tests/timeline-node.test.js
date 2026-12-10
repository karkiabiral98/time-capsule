/* ============================================================
   TIME CAPSULE — timeline-node tests (run with Node, no packages)
     node tests/timeline-node.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const { buildNodes } = require('../js/timeline-node.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('timeline-node');

// "today" is Dec 10, 2026.
const today = new Date(2026, 11, 10); // local Dec 10, 2026

check('buildNodes spreads letters across the rail by openDate', () => {
  const letters = [
    { openDate: '2026-01-01' },
    { openDate: '2027-12-31' },
    { openDate: '2026-12-10' } // today
  ];
  const nodes = buildNodes(letters, today);
  assert.strictEqual(nodes.length, 3);
  // Oldest sits at the top (0), newest at the bottom (1).
  assert.strictEqual(nodes[0].date, '2026-01-01');
  assert.strictEqual(nodes[0].pos, 0);
  assert.strictEqual(nodes[2].date, '2027-12-31');
  assert.strictEqual(nodes[2].pos, 1);
  // The today-date node sits in between.
  assert.ok(nodes[1].pos > 0 && nodes[1].pos < 1);
});

check('buildNodes flags past / today / future against today', () => {
  const letters = [
    { openDate: '2026-01-01' }, // past
    { openDate: '2026-12-10' }, // today
    { openDate: '2027-12-31' }  // future
  ];
  const nodes = buildNodes(letters, today);
  assert.strictEqual(nodes[0].state, 'past');
  assert.strictEqual(nodes[1].state, 'today');
  assert.strictEqual(nodes[2].state, 'future');
});

check('buildNodes with a single letter centers it on the rail', () => {
  const nodes = buildNodes([{ openDate: '2028-06-01' }], today);
  assert.strictEqual(nodes.length, 1);
  assert.strictEqual(nodes[0].pos, 0.5);
  assert.strictEqual(nodes[0].state, 'future');
});

check('buildNodes with no letters returns an empty list', () => {
  assert.deepStrictEqual(buildNodes([], today), []);
  assert.deepStrictEqual(buildNodes(null, today), []);
});

check('buildNodes ignores rows without a valid openDate', () => {
  const letters = [
    { openDate: '2026-01-01' },
    { openDate: '' },
    { }
  ];
  const nodes = buildNodes(letters, today);
  assert.strictEqual(nodes.length, 1);
  assert.strictEqual(nodes[0].date, '2026-01-01');
});

check('buildNodes de-dupes identical openDates', () => {
  const letters = [
    { openDate: '2026-06-01' },
    { openDate: '2026-06-01' },
    { openDate: '2027-06-01' }
  ];
  const nodes = buildNodes(letters, today);
  assert.strictEqual(nodes.length, 2);
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
