/* ============================================================
   TIME CAPSULE — link tests (run with Node, no packages)
     node tests/link.test.js
   Covers: buildLink, parseLink, id validation, garbage rejection.
   ============================================================ */
'use strict';
const assert = require('assert');
const link = require('../lib/link.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('link helpers');

check('buildLink joins origin, id, and key correctly', () => {
  const url = link.buildLink('https://example.com', 'TC-261208-ABCDEFGH', 'secretkey123');
  assert.strictEqual(url, 'https://example.com/#/l/TC-261208-ABCDEFGH.secretkey123');
});

check('buildLink handles origin with trailing slash', () => {
  const url = link.buildLink('https://example.com/', 'TC-261208-ABCDEFGH', 'secretkey123');
  assert.strictEqual(url, 'https://example.com/#/l/TC-261208-ABCDEFGH.secretkey123');
});

check('buildLink handles origin with multiple trailing slashes', () => {
  const url = link.buildLink('https://example.com///', 'TC-261208-ABCDEFGH', 'secretkey123');
  assert.strictEqual(url, 'https://example.com/#/l/TC-261208-ABCDEFGH.secretkey123');
});

check('parseLink extracts id and key from valid hash', () => {
  const result = link.parseLink('#/l/TC-261208-ABCDEFGH.secretkey123');
  assert.deepStrictEqual(result, { id: 'TC-261208-ABCDEFGH', key: 'secretkey123' });
});

check('parseLink works without leading hash', () => {
  const result = link.parseLink('/l/TC-261208-ABCDEFGH.secretkey123');
  assert.deepStrictEqual(result, { id: 'TC-261208-ABCDEFGH', key: 'secretkey123' });
});

check('parseLink rejects garbage input', () => {
  const garbage = [
    '',
    'not a link',
    '#/l/',
    '#/l/idonly',
    '#/l/.keyonly',
    '#/l/id.',
    '#/x/id.key', // wrong prefix
    'https://example.com/#/l/id.key', // full URL not hash
  ];
  for (const g of garbage) {
    assert.strictEqual(link.parseLink(g), null, 'should reject: ' + g);
  }
});

check('parseLink rejects empty input', () => {
  assert.strictEqual(link.parseLink(''), null);
  assert.strictEqual(link.parseLink(null), null);
  assert.strictEqual(link.parseLink(undefined), null);
});

check('parseLink rejects id shorter than 16 chars', () => {
  assert.strictEqual(link.parseLink('#/l/short.key'), null);
  assert.strictEqual(link.parseLink('#/l/123456789012345.key'), null); // 15 chars
});

check('parseLink rejects id longer than 32 chars', () => {
  const longId = 'a'.repeat(33);
  assert.strictEqual(link.parseLink('#/l/' + longId + '.key'), null);
});

check('parseLink accepts id of exactly 16 chars', () => {
  const id16 = 'a'.repeat(16);
  const result = link.parseLink('#/l/' + id16 + '.key');
  assert.deepStrictEqual(result, { id: id16, key: 'key' });
});

check('parseLink accepts id of exactly 32 chars', () => {
  const id32 = 'a'.repeat(32);
  const result = link.parseLink('#/l/' + id32 + '.key');
  assert.deepStrictEqual(result, { id: id32, key: 'key' });
});

check('parseLink rejects id with invalid characters', () => {
  const invalid = [
    'TC-261208-ABCDEFGH!', // exclamation
    'TC-261208-ABCDEFGH@', // at
    'TC-261208-ABCDEFGH#', // hash
    'TC-261208-ABCDEFGH$', // dollar
    'TC-261208-ABCDEFGH%', // percent
    'TC-261208-ABCDEFGH^', // caret
    'TC-261208-ABCDEFGH&', // ampersand
    'TC-261208-ABCDEFGH*', // asterisk
    'TC-261208-ABCDEFGH(', // paren
    'TC-261208-ABCDEFGH)', // paren
    'TC-261208-ABCDEFGH=', // equals
    'TC-261208-ABCDEFGH+', // plus
    'TC-261208-ABCDEFGH/', // slash
    'TC-261208-ABCDEFGH?', // question
    'TC-261208-ABCDEFGH.', // dot (in id)
    'TC 261208 ABCDEFGH',  // space
  ];
  for (const id of invalid) {
    assert.strictEqual(link.parseLink('#/l/' + id + '.key'), null, 'should reject id: ' + id);
  }
});

check('parseLink accepts valid id characters (A-Z a-z 0-9 _ -)', () => {
  const valid = [
    'TC-261208-ABCDEFGH',
    'TC_261208_ABCDEFGH',
    'abcdefghijklmnop',
    'ABCDEFGHIJKLMNOP',
    '1234567890123456',
    'a-b-c-d-e-f-g-h-i-j',
    'a_b_c_d_e_f_g_h_i_j',
  ];
  for (const id of valid) {
    const result = link.parseLink('#/l/' + id + '.key');
    assert.deepStrictEqual(result, { id: id, key: 'key' }, 'should accept id: ' + id);
  }
});

check('parseLink rejects missing key', () => {
  assert.strictEqual(link.parseLink('#/l/TC-261208-ABCDEFGH.'), null);
});

check('ID_REGEX is exposed and matches valid ids', () => {
  assert.ok(link.ID_REGEX instanceof RegExp);
  assert.ok(link.ID_REGEX.test('TC-261208-ABCDEFGH'));
  assert.ok(!link.ID_REGEX.test('short'));
  assert.ok(!link.ID_REGEX.test('a'.repeat(33)));
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));