/* ============================================================
   TIME CAPSULE — store tests (run with Node, no packages)
     node tests/store.test.js
   Covers: LocalStore put/get/remove/list round trip,
   existing letters in old format still list,
   ServerStore throws "not configured".
   Uses a fake in-memory localStorage.
   ============================================================ */
'use strict';
const assert = require('assert');
const store = require('../lib/store.js');

/* Fake localStorage for Node testing */
function makeFakeStorage() {
  var fakeStorage = {};
  return {
    getItem: function (key) { return key in fakeStorage ? fakeStorage[key] : null; },
    setItem: function (key, value) { fakeStorage[key] = String(value); },
    removeItem: function (key) { delete fakeStorage[key]; },
    clear: function () { for (var k in fakeStorage) delete fakeStorage[k]; },
    get length() { return Object.keys(fakeStorage).length; },
    key: function (i) { return Object.keys(fakeStorage)[i] || null; },
  };
}

function sampleLetter(id, overrides) {
  const base = {
    id: id,
    recipient: 'future me',
    sender: 'me',
    subject: 'Test Subject',
    message: 'Dear self, hold on.',
    openDate: '2027-12-08',
    image: null,
    createdAt: '2026-12-08T09:00:00.000Z',
    sealedAt: '2026-12-08T09:00:00.000Z',
    openedAt: null,
    status: 'sealed',
  };
  return Object.assign(base, overrides || {});
}

let passed = 0;
let total = 0;
let queue = Promise.resolve();

function check(name, fn) {
  total++;
  // chain onto the queue so tests run one after another,
  // never sharing globalThis.localStorage at the same time
  queue = queue.then(function () {
    return fn().then(function () {
      passed++;
      console.log('  ok  ' + name);
    }).catch(function (e) {
      console.error('FAIL: ' + name + ' - ' + e.message);
    });
  });
}

console.log('store helpers');

check('LocalStore put/get round trip', async () => {
  globalThis.localStorage = makeFakeStorage();
  const ls = store.LocalStore();
  const letter = sampleLetter('TC-261208-ABCD');
  await ls.put(letter.id, letter);
  const got = await ls.get(letter.id);
  assert.deepStrictEqual(got, letter);
});

check('LocalStore get returns null for missing id', async () => {
  globalThis.localStorage = makeFakeStorage();
  const ls = store.LocalStore();
  const got = await ls.get('nonexistent');
  assert.strictEqual(got, null);
});

check('LocalStore put overwrites existing id', async () => {
  globalThis.localStorage = makeFakeStorage();
  const ls = store.LocalStore();
  const letter1 = sampleLetter('TC-261208-ABCD', { message: 'first' });
  const letter2 = sampleLetter('TC-261208-ABCD', { message: 'second' });
  await ls.put(letter1.id, letter1);
  await ls.put(letter2.id, letter2);
  const got = await ls.get(letter1.id);
  assert.strictEqual(got.message, 'second');
});

check('LocalStore remove deletes the letter', async () => {
  globalThis.localStorage = makeFakeStorage();
  const ls = store.LocalStore();
  const letter = sampleLetter('TC-261208-ABCD');
  await ls.put(letter.id, letter);
  await ls.remove(letter.id);
  const got = await ls.get(letter.id);
  assert.strictEqual(got, null);
});

check('LocalStore list returns letters newest first', async () => {
  globalThis.localStorage = makeFakeStorage();
  const ls = store.LocalStore();
  const a = sampleLetter('TC-261208-AAAA', { createdAt: '2026-12-08T08:00:00.000Z' });
  const b = sampleLetter('TC-261208-BBBB', { createdAt: '2026-12-08T09:00:00.000Z' });
  const c = sampleLetter('TC-261208-CCCC', { createdAt: '2026-12-08T10:00:00.000Z' });
  await ls.put(b.id, b);
  await ls.put(a.id, a);
  await ls.put(c.id, c);
  var list = await ls.list();
  assert.strictEqual(list.length, 3);
  assert.strictEqual(list[0].id, 'TC-261208-CCCC');
  assert.strictEqual(list[1].id, 'TC-261208-BBBB');
  assert.strictEqual(list[2].id, 'TC-261208-AAAA');
});

check('LocalStore list returns copies, not references', async () => {
  globalThis.localStorage = makeFakeStorage();
  const ls = store.LocalStore();
  const letter = sampleLetter('TC-261208-ABCD');
  await ls.put(letter.id, letter);
  var list = await ls.list();
  list[0].message = 'tampered';
  var got = await ls.get(letter.id);
  assert.strictEqual(got.message, 'Dear self, hold on.');
});

check('LocalStore handles empty storage gracefully', async () => {
  globalThis.localStorage = makeFakeStorage();
  const ls = store.LocalStore();
  var list = await ls.list();
  assert.deepStrictEqual(list, []);
});

check('LocalStore survives corrupted JSON in localStorage', async () => {
  globalThis.localStorage = makeFakeStorage();
  globalThis.localStorage.setItem('timeCapsules', 'not valid json{');
  const ls = store.LocalStore();
  var list = await ls.list();
  assert.deepStrictEqual(list, []);
  // Put should still work after corruption
  const letter = sampleLetter('TC-261208-ABCD');
  await ls.put(letter.id, letter);
  var got = await ls.get(letter.id);
  assert.deepStrictEqual(got, letter);
});

check('LocalStore existing letters in old format still list', async () => {
  globalThis.localStorage = makeFakeStorage();
  // Simulate letters saved by the old app (before crypto/link/store)
  // They have the same shape but may lack some newer fields
  var oldLetters = [
    {
      id: 'OLD-261208-001',
      recipient: 'grandma',
      sender: 'me',
      subject: null,
      message: 'Love you grams',
      openDate: '2025-12-25',
      image: null,
      createdAt: '2024-12-01T10:00:00.000Z',
      sealedAt: '2024-12-01T10:00:00.000Z',
      openedAt: null,
      status: 'sealed',
    },
    {
      id: 'OLD-261208-002',
      recipient: 'future me',
      sender: 'past me',
      subject: 'Remember this',
      message: 'Life goes fast',
      openDate: '2030-01-01',
      createdAt: '2025-06-15T12:00:00.000Z',
      sealedAt: '2025-06-15T12:00:00.000Z',
      // missing image, openedAt, status — old format
    },
  ];
  globalThis.localStorage.setItem('timeCapsules', JSON.stringify(oldLetters));

  const ls = store.LocalStore();
  var list = await ls.list();
  assert.strictEqual(list.length, 2);
  // newest first by createdAt (2025 letter is newer than 2024 letter)
  assert.strictEqual(list[0].id, 'OLD-261208-002');
  assert.strictEqual(list[1].id, 'OLD-261208-001');
  // Missing fields should be undefined, not cause errors
  // (OLD-261208-002 is the newer one and lacks image/openedAt/status)
  assert.strictEqual(list[0].image, undefined);
  assert.strictEqual(list[0].openedAt, undefined);
  assert.strictEqual(list[0].status, undefined);
});

check('ServerStore throws "not configured" for all methods', async () => {
  const ss = store.ServerStore();
  var methods = ['put', 'get', 'remove', 'list'];
  for (var m = 0; m < methods.length; m++) {
    try {
      await ss[methods[m]]('id', {});
      assert.fail('ServerStore.' + methods[m] + ' must throw');
    } catch (e) {
      assert.strictEqual(e.message, 'ServerStore not configured');
    }
  }
});

// All tests are chained onto `queue`, so wait for it to finish
queue.then(function () {
  console.log('passed ' + passed + '/' + total + ' test' + (passed === 1 ? '' : 's'));
  if (passed < total) process.exit(1);
});