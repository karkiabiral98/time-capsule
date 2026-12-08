/* ============================================================
   TIME CAPSULE — backup tests (run with Node, no packages)
     node tests/backup.test.js
   Covers the pure backup core: serialise, parse, merge —
   an empty export, a full round trip, a duplicate id,
   a conflicting id, a malformed file, an unknown format.
   The browser download / quota handling needs a browser —
   see MANUAL CHECKS.
   ============================================================ */
'use strict';
const assert = require('assert');
const bkp = require('../lib/backup.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

function letter(id, extra) {
  const base = {
    id: id,
    recipient: 'future me',
    sender: 'me',
    subject: null,
    message: 'Dear self, hold on.',
    openDate: '2027-12-08',
    image: 'data:image/jpeg;base64,/9j/4AAQ', // photos must ride along
    createdAt: '2026-12-08T09:00:00.000Z',
    sealedAt: '2026-12-08T09:00:00.000Z',
    openedAt: null,
    status: 'sealed',
  };
  return Object.assign(base, extra || {});
}

console.log('backup helpers');

check('serialise an empty vault still writes a valid, honest file', () => {
  const r = bkp.serialise([]);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.count, 0);
  const doc = JSON.parse(r.json);
  assert.strictEqual(doc.format, 'time-capsule/1');
  assert.strictEqual(doc.count, 0);
  assert.deepStrictEqual(doc.letters, []);
});

check('a full round trip: serialise then parse gives back the same letters', () => {
  const a = letter('TC-261208-ABCD');
  const b = letter('TC-261208-EFGH', { message: 'a second one' });
  const out = bkp.serialise([a, b]);
  assert.strictEqual(out.ok, true);
  const back = bkp.parse(out.json);
  assert.strictEqual(back.ok, true);
  assert.deepStrictEqual(back.letters, [a, b]);
  // the photograph survived the trip — a backup that drops it is not a backup
  assert.strictEqual(back.letters[0].image, a.image);
});

check('merge skips an identical id without touching the existing letter', () => {
  const a = letter('TC-261208-ABCD');
  const existing = [a];
  const r = bkp.merge(existing, [Object.assign({}, a)]);
  assert.strictEqual(r.added, 0);
  assert.strictEqual(r.skipped, 1);
  assert.strictEqual(r.refused, 0);
  assert.deepStrictEqual(r.conflicts, []);
  assert.strictEqual(r.letters.length, 1);
  assert.strictEqual(r.letters[0], a); // the original object, not a copy
});

check('merge adds a genuinely new id', () => {
  const a = letter('TC-261208-ABCD');
  const n = letter('TC-261208-NEW1');
  const r = bkp.merge([a], [n]);
  assert.strictEqual(r.added, 1);
  assert.strictEqual(r.letters.length, 2);
});

check('merge refuses a conflicting id and never overwrites the existing letter', () => {
  const a = letter('TC-261208-ABCD');
  const r = bkp.merge([a], [letter('TC-261208-ABCD', { message: 'changed somewhere else' })]);
  assert.strictEqual(r.added, 0);
  assert.strictEqual(r.skipped, 0);
  assert.strictEqual(r.refused, 1);
  assert.strictEqual(r.letters.length, 1);
  assert.strictEqual(r.letters[0].message, 'Dear self, hold on.'); // existing kept
  assert.strictEqual(r.conflicts.length, 1);
  assert.strictEqual(r.conflicts[0].id, 'TC-261208-ABCD');
  assert.strictEqual(r.conflicts[0].recipient, 'future me'); // reportable by To: line
  assert.strictEqual(r.conflicts[0].openDate, '2027-12-08'); // and delivery date
});

check('parse refuses a malformed file with a plain message', () => {
  const r = bkp.parse('{ this is not json');
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.letters.length, 0);
  assert.ok(r.reason.length > 0, 'refusal must say why, in plain words');
  assert.ok(!r.reason.includes('{ this is not json'), 'no raw file content echoed back');
});

check('parse refuses a non-backup file', () => {
  const r = bkp.parse('{"hello": true}');
  assert.strictEqual(r.ok, false);
  assert.ok(r.reason.length > 0);
});

check('parse refuses an unknown format version', () => {
  const r = bkp.parse('{"format":"time-capsule/0","exportedAt":"2020-01-01","count":0,"letters":[]}');
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.letters.length, 0);
  assert.ok(r.reason.length > 0);
});

check('parse refuses a backup whose letters have no id', () => {
  const r = bkp.parse('{"format":"time-capsule/1","exportedAt":"2020-01-01","count":1,"letters":[{"recipient":"x"}]}');
  assert.strictEqual(r.ok, false);
  assert.ok(r.reason.length > 0);
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
