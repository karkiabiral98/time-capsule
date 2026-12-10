/* ============================================================
   TIME CAPSULE — sender-side delivery tests (Node, no packages)
     node tests/send.test.js
   prepareSend is driven with REAL Web Crypto and a fake server
   store. It never touches the network. Node 18+ has
   globalThis.crypto.subtle built in.
   ============================================================ */
'use strict';
const assert = require('assert');
const send = require('../lib/send.js');
const cryptoLib = require('../lib/crypto.js');
const link = require('../lib/link.js');
const unlock = require('../lib/unlock.js');

/* Real Web Crypto, but the random id bytes come from a controlled
   source so "two sends give different ids" is deterministic. */
let counter = 0;
const deps = {
  store: null, // set per test
  crypto: cryptoLib,
  link: link,
  unlock: unlock,
  now: Date.UTC(2026, 11, 8, 12, 0, 0), // fixed "today" for date math
  randomBytes: function () {
    counter += 1;
    const b = new Uint8Array(16);
    for (let i = 0; i < 16; i++) b[i] = (0x41 + i) & 0x7f; // printable-ish
    b[15] = counter & 0x7f; // distinct per call
    return b;
  },
  b64url: function (bytes) {
    const b64 = Buffer.from(bytes).toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+/g, '');
  },
};

const letter = {
  to: 'Arina',
  from: 'Abiral',
  body: 'My secret sentence: sunflower honey mustard',
  writtenAt: '2026-12-08T12:00:00.000Z',
};

/* Fake store: records the exact put() arguments, resolves or rejects */
function fakeStore(rejectWith) {
  const record = { putArgs: null, putKey: null };
  record.put = function (id, unlockAt, iv, ct) {
    record.putKey = { id: id, unlockAt: unlockAt, iv: iv, ct: ct };
    record.putArgs = record.putKey;
    if (rejectWith) return Promise.reject(new Error(rejectWith));
    return Promise.resolve();
  };
  return record;
}

let passed = 0;
function check(name, fn) {
  total++;
  queue = queue.then(() =>
    fn().then(() => {
      passed++;
      console.log('  ok  ' + name);
    }, (e) => {
      console.error('FAIL: ' + name + ' - ' + e.message);
    })
  );
}
let total = 0;
let queue = Promise.resolve();

console.log('sender delivery (prepareSend)');

check('success path returns {id, keyB64, unlockAt}', async () => {
  const store = fakeStore();
  deps.store = store;
  const r = await send.prepareSend({ letter: letter, dateStr: '2027-12-08', deps: deps });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(typeof r.id, 'string');
  assert.strictEqual(r.id.length, 22, 'id is 22 base64url chars');
  assert.ok(link.ID_REGEX.test(r.id), 'id passes the link id regex');
  assert.strictEqual(typeof r.keyB64, 'string');
  assert.strictEqual(r.keyB64.length, 43, 'raw 256-bit key in base64url is 43 chars');
  assert.strictEqual(r.unlockAt, unlock.dateToUnlockIso('2027-12-08'));
  assert.ok(store.putKey, 'store.put was called');
  assert.strictEqual(store.putKey.id, r.id);
  assert.strictEqual(store.putKey.unlockAt, r.unlockAt);
});

check('the object stored on the server has EXACTLY id, unlockAt, iv, ct', async () => {
  const store = fakeStore();
  deps.store = store;
  const r = await send.prepareSend({ letter: letter, dateStr: '2027-12-08', deps: deps });
  assert.strictEqual(r.ok, true);
  const keys = Object.keys(store.putKey).sort();
  assert.deepStrictEqual(keys, ['ct', 'id', 'iv', 'unlockAt']);
});

check('the stored JSON leaks NO letter words and NO key', async () => {
  const store = fakeStore();
  deps.store = store;
  const r = await send.prepareSend({ letter: letter, dateStr: '2027-12-08', deps: deps });
  assert.strictEqual(r.ok, true);
  const blob = JSON.stringify(store.putKey);
  const secretWords = ['sunflower', 'honey', 'mustard', 'Arina', 'Abiral', r.keyB64];
  for (const w of secretWords) {
    assert.ok(!blob.includes(w), 'server payload must not contain: ' + w);
  }
});

check('past date is refused with the plain message and nothing is stored', async () => {
  const store = fakeStore();
  deps.store = store;
  const r = await send.prepareSend({ letter: letter, dateStr: '2026-12-08', deps: deps });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'Pick a date that is still in the future.');
  assert.strictEqual(store.putKey, null, 'store.put must not be called');
});

check('an invalid date string is refused with the plain message', async () => {
  const store = fakeStore();
  deps.store = store;
  const r = await send.prepareSend({ letter: letter, dateStr: 'not a date', deps: deps });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'Pick a date that is still in the future.');
  assert.strictEqual(store.putKey, null);
});

check('oversized ciphertext is refused with the plain message', async () => {
  const store = fakeStore();
  deps.store = store;
  const big = Object.assign({}, letter, {
    body: 'x'.repeat(6 * 1024 * 1024), // encrypts to > 900000 base64 chars
  });
  const r = await send.prepareSend({ letter: big, dateStr: '2027-12-08', deps: deps });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'This letter is too large to send. Try a smaller photo.');
  assert.strictEqual(store.putKey, null, 'nothing must reach the server');
});

check('a server failure surfaces the plain message', async () => {
  const store = fakeStore('The server could not save this letter.');
  deps.store = store;
  const r = await send.prepareSend({ letter: letter, dateStr: '2027-12-08', deps: deps });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.error, 'The server could not save this letter.');
});

check('two sends give different ids', async () => {
  const store = fakeStore();
  deps.store = store;
  const a = await send.prepareSend({ letter: letter, dateStr: '2027-12-08', deps: deps });
  const b = await send.prepareSend({ letter: letter, dateStr: '2027-12-08', deps: deps });
  assert.strictEqual(a.ok, true);
  assert.strictEqual(b.ok, true);
  assert.notStrictEqual(a.id, b.id, 'ids must differ between sends');
});

// Wait for all queued tests to complete
queue.then(function () {
  console.log('passed ' + passed + '/' + total + ' test' + (passed === 1 ? '' : 's'));
  if (passed < total) process.exit(1);
});
