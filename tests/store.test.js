/* ============================================================
   TIME CAPSULE — store tests (run with Node, no packages)
     node tests/store.test.js
   Covers: LocalStore put/get/remove/list round trip,
   existing letters in old format still list,
   ServerStore throws "not configured" and error mappings,
   fetch-shape verification with mock fetch.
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

/* Mock fetch — captures calls, configurable responses */
function makeFetchMock() {
  var fetchCalls = [];
  var responses = [];
  var rejectError = null; // when set, fetch rejects with this error

  function mockFetch(url, init) {
    fetchCalls.push({ url: url, method: init.method, headers: init.headers, body: init.body });
    if (rejectError) {
      return Promise.reject(rejectError);
    }
    var respDef = responses.shift() || { ok: true, status: 200, json: [] };
    return Promise.resolve({
      ok: respDef.ok,
      status: respDef.status,
      statusText: respDef.statusText || 'OK',
      json: function () { return Promise.resolve(respDef.json); },
      text: function () { return Promise.resolve(''); },
    });
  }

  mockFetch.calls = function () { return fetchCalls.slice(); };
  mockFetch.setResponses = function (arr) { responses = arr.slice(); };
  mockFetch.setReject = function (err) { rejectError = err; };

  return mockFetch;
}

/* Async-aware check: chains onto a queue so tests run in order */
let passed = 0;
let total = 0;
let queue = Promise.resolve();

function check(name, fn) {
  total++;
  queue = queue.then(function () {
    return fn().then(function () {
      passed++;
      console.log('  ok  ' + name);
    }, function (e) {
      console.error('FAIL: ' + name + ' - ' + e.message);
    });
  });
}

console.log('store helpers');

check('LocalStore put/get round trip', async function () {
  globalThis.localStorage = makeFakeStorage();
  var ls = store.LocalStore();
  var letter = sampleLetter('TC-261208-ABCD');
  await ls.put(letter.id, letter);
  var got = await ls.get(letter.id);
  assert.deepStrictEqual(got, letter);
});

check('LocalStore get returns null for missing id', async function () {
  globalThis.localStorage = makeFakeStorage();
  var ls = store.LocalStore();
  var got = await ls.get('nonexistent');
  assert.strictEqual(got, null);
});

check('LocalStore put overwrites existing id', async function () {
  globalThis.localStorage = makeFakeStorage();
  var ls = store.LocalStore();
  var letter1 = sampleLetter('TC-261208-ABCD', { message: 'first' });
  var letter2 = sampleLetter('TC-261208-ABCD', { message: 'second' });
  await ls.put(letter1.id, letter1);
  await ls.put(letter2.id, letter2);
  var got = await ls.get(letter1.id);
  assert.strictEqual(got.message, 'second');
});

check('LocalStore remove deletes the letter', async function () {
  globalThis.localStorage = makeFakeStorage();
  var ls = store.LocalStore();
  var letter = sampleLetter('TC-261208-ABCD');
  await ls.put(letter.id, letter);
  await ls.remove(letter.id);
  var got = await ls.get(letter.id);
  assert.strictEqual(got, null);
});

check('LocalStore list returns letters newest first', async function () {
  globalThis.localStorage = makeFakeStorage();
  var ls = store.LocalStore();
  var a = sampleLetter('TC-261208-AAAA', { createdAt: '2026-12-08T08:00:00.000Z' });
  var b = sampleLetter('TC-261208-BBBB', { createdAt: '2026-12-08T09:00:00.000Z' });
  var c = sampleLetter('TC-261208-CCCC', { createdAt: '2026-12-08T10:00:00.000Z' });
  await ls.put(b.id, b);
  await ls.put(a.id, a);
  await ls.put(c.id, c);
  var list = await ls.list();
  assert.strictEqual(list.length, 3);
  assert.strictEqual(list[0].id, 'TC-261208-CCCC');
  assert.strictEqual(list[1].id, 'TC-261208-BBBB');
  assert.strictEqual(list[2].id, 'TC-261208-AAAA');
});

check('LocalStore list returns copies, not references', async function () {
  globalThis.localStorage = makeFakeStorage();
  var ls = store.LocalStore();
  var letter = sampleLetter('TC-261208-ABCD');
  await ls.put(letter.id, letter);
  var list = await ls.list();
  list[0].message = 'tampered';
  var got = await ls.get(letter.id);
  assert.strictEqual(got.message, 'Dear self, hold on.');
});

check('LocalStore handles empty storage gracefully', async function () {
  globalThis.localStorage = makeFakeStorage();
  var ls = store.LocalStore();
  var list = await ls.list();
  assert.deepStrictEqual(list, []);
});

check('LocalStore survives corrupted JSON in localStorage', async function () {
  globalThis.localStorage = makeFakeStorage();
  globalThis.localStorage.setItem('timeCapsules', 'not valid json{');
  var ls = store.LocalStore();
  var list = await ls.list();
  assert.deepStrictEqual(list, []);
  var letter = sampleLetter('TC-261208-ABCD');
  await ls.put(letter.id, letter);
  var got = await ls.get(letter.id);
  assert.deepStrictEqual(got, letter);
});

check('LocalStore existing letters in old format still list', async function () {
  globalThis.localStorage = makeFakeStorage();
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
  var ls = store.LocalStore();
  var list = await ls.list();
  assert.strictEqual(list.length, 2);
  assert.strictEqual(list[0].id, 'OLD-261208-002');
  assert.strictEqual(list[1].id, 'OLD-261208-001');
  assert.strictEqual(list[0].image, undefined);
  assert.strictEqual(list[0].openedAt, undefined);
  assert.strictEqual(list[0].status, undefined);
});

check('ServerStore throws "not configured" for put/get without config', async function () {
  var ss = store.ServerStore(); // no config
  var methods = ['put', 'get'];
  for (var m = 0; m < methods.length; m++) {
    try {
      await ss[methods[m]]('id', 'date', 'iv', 'ct');
      assert.fail('ServerStore.' + methods[m] + ' must throw');
    } catch (e) {
      assert.strictEqual(e.message, 'ServerStore not configured');
    }
  }
});

check('ServerStore placeholder config refuses to send any request', async function () {
  var fetchMock = makeFetchMock();
  var ss = store.ServerStore(
    { SUPABASE_URL: 'PASTE_PROJECT_URL_HERE', SUPABASE_PUBLISHABLE_KEY: 'PASTE_PUBLISHABLE_KEY_HERE' },
    fetchMock
  );
  try {
    await ss.put('id', 'date', 'iv', 'ct');
    assert.fail('should throw for placeholder config');
  } catch (e) {
    assert.strictEqual(e.message, 'ServerStore not configured');
  }
  assert.strictEqual(fetchMock.calls().length, 0, 'no fetch calls should be made');
});

check('ServerStore.put sends correct URL, method, headers, body shape', async function () {
  var fetchMock = makeFetchMock();
  fetchMock.setResponses([{ ok: true, status: 200, json: [] }]);
  var ss = store.ServerStore(
    { SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'pk-test' },
    fetchMock
  );
  await ss.put('TC-261208-XYZZ', '2027-03-03T18:15:00.000Z', 'iv-base64', 'ct-base64');
  var call = fetchMock.calls()[0];
  assert.ok(call, 'fetch should have been called');
  assert.strictEqual(call.method, 'POST');
  assert.ok(call.url.includes('/rest/v1/capsules'), 'URL should include /rest/v1/capsules');
  assert.strictEqual(call.headers['apikey'], 'pk-test');
  assert.strictEqual(call.headers['Authorization'], 'Bearer pk-test');
  assert.strictEqual(call.headers['Content-Type'], 'application/json');
  assert.strictEqual(call.headers['Prefer'], 'return=minimal');
  // Body contains ONLY id, unlock_at, iv, ct
  var body = JSON.parse(call.body);
  assert.strictEqual(Object.keys(body).length, 4);
  assert.strictEqual(body.id, 'TC-261208-XYZZ');
  assert.strictEqual(body.unlock_at, '2027-03-03T18:15:00.000Z');
  assert.strictEqual(body.iv, 'iv-base64');
  assert.strictEqual(body.ct, 'ct-base64');
});

check('ServerStore.get sends correct URL, method, headers, body shape', async function () {
  var fetchMock = makeFetchMock();
  fetchMock.setResponses([{ ok: true, status: 200, json: [] }]);
  var ss = store.ServerStore(
    { SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'pk-test' },
    fetchMock
  );
  await ss.get('TC-261208-XYZZ');
  var call = fetchMock.calls()[0];
  assert.ok(call, 'fetch should have been called');
  assert.strictEqual(call.method, 'POST');
  assert.ok(call.url.includes('/rest/v1/rpc/get_capsule'), 'URL should include /rest/v1/rpc/get_capsule');
  assert.strictEqual(call.headers['apikey'], 'pk-test');
  assert.strictEqual(call.headers['Authorization'], 'Bearer pk-test');
  assert.strictEqual(call.headers['Content-Type'], 'application/json');
  assert.strictEqual(call.headers['Prefer'], 'return=minimal');
  // Body contains ONLY p_id
  var body = JSON.parse(call.body);
  assert.strictEqual(Object.keys(body).length, 1);
  assert.strictEqual(body.p_id, 'TC-261208-XYZZ');
});

check('ServerStore.get returns null for unknown id (empty rows)', async function () {
  var fetchMock = makeFetchMock();
  fetchMock.setResponses([{ ok: true, status: 200, json: [] }]);
  var ss = store.ServerStore(
    { SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'pk-test' },
    fetchMock
  );
  var result = await ss.get('nonexistent');
  assert.strictEqual(result, null);
});

check('ServerStore.get returns {id, unlockAt, serverNow, released, iv, ct} on success', async function () {
  var fetchMock = makeFetchMock();
  fetchMock.setResponses([{
    ok: true, status: 200,
    json: [{ id: 'TC-261208-XYZZ', unlock_at: '2026-12-08T09:00:00Z', server_now: '2026-12-08T09:30:00Z', released: false, iv: 'iv123', ct: 'ct456' }]
  }]);
  var ss = store.ServerStore(
    { SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'pk-test' },
    fetchMock
  );
  var result = await ss.get('TC-261208-XYZZ');
  assert.ok(result !== null);
  assert.strictEqual(result.id, 'TC-261208-XYZZ');
  assert.strictEqual(result.unlockAt, '2026-12-08T09:00:00Z');
  assert.strictEqual(result.serverNow, '2026-12-08T09:30:00Z');
  assert.strictEqual(result.released, false);
  assert.strictEqual(result.iv, 'iv123');
  assert.strictEqual(result.ct, 'ct456');
});

check('ServerStore.put maps network down error', async function () {
  var fetchMock = makeFetchMock();
  fetchMock.setReject(new Error('NetworkError'));
  var ss = store.ServerStore(
    { SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'pk-test' },
    fetchMock
  );
  try {
    await ss.put('id', 'date', 'iv', 'ct');
    assert.fail('must throw');
  } catch (e) {
    assert.strictEqual(e.message, 'Could not reach the server. Check your connection and try again.');
  }
});

check('ServerStore.put maps 4xx/5xx error', async function () {
  var fetchMock = makeFetchMock();
  fetchMock.setResponses([{ ok: false, status: 500, statusText: 'Internal Server Error', json: {} }]);
  var ss = store.ServerStore(
    { SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'pk-test' },
    fetchMock
  );
  try {
    await ss.put('id', 'date', 'iv', 'ct');
    assert.fail('must throw');
  } catch (e) {
    assert.strictEqual(e.message, 'The server could not save this letter.');
  }
});

check('ServerStore.get maps network down error', async function () {
  var fetchMock = makeFetchMock();
  fetchMock.setReject(new Error('NetworkError'));
  var ss = store.ServerStore(
    { SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'pk-test' },
    fetchMock
  );
  try {
    await ss.get('id');
    assert.fail('must throw');
  } catch (e) {
    assert.strictEqual(e.message, 'Could not reach the server. Check your connection and try again.');
  }
});

check('ServerStore.get maps 4xx/5xx error', async function () {
  var fetchMock = makeFetchMock();
  fetchMock.setResponses([{ ok: false, status: 400, statusText: 'Bad Request', json: {} }]);
  var ss = store.ServerStore(
    { SUPABASE_URL: 'https://example.com', SUPABASE_PUBLISHABLE_KEY: 'pk-test' },
    fetchMock
  );
  try {
    await ss.get('id');
    assert.fail('must throw');
  } catch (e) {
    assert.strictEqual(e.message, 'The server could not load this letter.');
  }
});

check('ServerStore.remove throws "Not supported on the server."', async function () {
  var ss = store.ServerStore();
  try {
    await ss.remove('id');
    assert.fail('must throw');
  } catch (e) {
    assert.strictEqual(e.message, 'Not supported on the server.');
  }
});

check('ServerStore.list throws "Not supported on the server."', async function () {
  var ss = store.ServerStore();
  try {
    await ss.list();
    assert.fail('must throw');
  } catch (e) {
    assert.strictEqual(e.message, 'Not supported on the server.');
  }
});

// Wait for all queued tests to complete
queue.then(function () {
  console.log('passed ' + passed + '/' + total + ' test' + (passed === 1 ? '' : 's'));
  if (passed < total) process.exit(1);
});