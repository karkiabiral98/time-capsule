/* ============================================================
   TIME CAPSULE — crypto tests (run with Node, no packages)
     node tests/crypto.test.js
   Covers the pure crypto core: key gen, export/import,
   encrypt/decrypt round trip, unicode, long body,
   two encryptions differ, wrong key throws, tamper throws.
   ============================================================ */
'use strict';
const assert = require('assert');
const crypto = require('../lib/crypto.js');

// Node 18+ has globalThis.crypto.subtle built-in
// For older Node, this test would need a polyfill but we assume modern Node.

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

function sampleLetter(overrides) {
  const base = {
    id: 'TC-261208-ABCD',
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

console.log('crypto helpers');

check('generateKey produces a CryptoKey', async () => {
  const key = await crypto.generateKey();
  assert.ok(key);
  assert.strictEqual(key.type, 'secret');
  assert.strictEqual(key.algorithm.name, 'AES-GCM');
  assert.strictEqual(key.algorithm.length, 256);
  assert.ok(key.usages.includes('encrypt'));
  assert.ok(key.usages.includes('decrypt'));
});

check('exportKey and importKey round trip', async () => {
  const key = await crypto.generateKey();
  const exported = await crypto.exportKey(key);
  assert.ok(typeof exported === 'string' && exported.length > 0);
  // no padding chars
  assert.ok(!exported.includes('='));
  assert.ok(!exported.includes('+'));
  assert.ok(!exported.includes('/'));
  const imported = await crypto.importKey(exported);
  assert.ok(imported);
  assert.strictEqual(imported.type, 'secret');
});

check('encryptLetter returns {v:1, iv, ct} all base64url', async () => {
  const key = await crypto.generateKey();
  const letter = sampleLetter();
  const payload = await crypto.encryptLetter(letter, key);
  assert.strictEqual(payload.v, 1);
  assert.ok(typeof payload.iv === 'string' && payload.iv.length > 0);
  assert.ok(typeof payload.ct === 'string' && payload.ct.length > 0);
  // no padding chars in either
  assert.ok(!payload.iv.includes('='));
  assert.ok(!payload.ct.includes('='));
});

check('decryptLetter round trip restores the exact letter object', async () => {
  const key = await crypto.generateKey();
  const letter = sampleLetter();
  const payload = await crypto.encryptLetter(letter, key);
  const decrypted = await crypto.decryptLetter(payload, key);
  assert.deepStrictEqual(decrypted, letter);
});

check('unicode and long body survive round trip', async () => {
  const key = await crypto.generateKey();
  const letter = sampleLetter({
    message: '🎉 Unicode: café, naïve, résumé — and a long body. '.repeat(200) + ' 🌏',
    subject: 'Subject with 中文 and 🎭',
  });
  const payload = await crypto.encryptLetter(letter, key);
  const decrypted = await crypto.decryptLetter(payload, key);
  assert.deepStrictEqual(decrypted, letter);
});

check('two encryptions of the same letter give different ciphertext', async () => {
  const key = await crypto.generateKey();
  const letter = sampleLetter();
  const p1 = await crypto.encryptLetter(letter, key);
  const p2 = await crypto.encryptLetter(letter, key);
  assert.notStrictEqual(p1.ct, p2.ct);
  assert.notStrictEqual(p1.iv, p2.iv);
  // both still decrypt correctly
  const d1 = await crypto.decryptLetter(p1, key);
  const d2 = await crypto.decryptLetter(p2, key);
  assert.deepStrictEqual(d1, letter);
  assert.deepStrictEqual(d2, letter);
});

check('wrong key throws plain Error', async () => {
  const key1 = await crypto.generateKey();
  const key2 = await crypto.generateKey();
  const letter = sampleLetter();
  const payload = await crypto.encryptLetter(letter, key1);
  let threw = false;
  try {
    await crypto.decryptLetter(payload, key2);
  } catch (e) {
    threw = true;
    assert.strictEqual(e.message, 'Could not open this letter. The link may be incomplete.');
  }
  assert.ok(threw, 'must throw on wrong key');
});

check('flipped byte in ciphertext throws plain Error', async () => {
  const key = await crypto.generateKey();
  const letter = sampleLetter();
  const payload = await crypto.encryptLetter(letter, key);
  // tamper: flip one byte in ct (base64url decode, flip, re-encode)
  const ctBytes = crypto.fromBase64Url ? crypto.fromBase64Url(payload.ct) : (function() {
    // duplicate the logic since it's not exported — use a simple approach
    var b64 = payload.ct.replace(/-/g, '+').replace(/_/g, '/');
    var pad = (4 - (b64.length % 4)) % 4;
    b64 += '='.repeat(pad);
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  })();
  ctBytes[0] ^= 0xff; // flip all bits of first byte
  // re-encode to base64url
  var b64 = btoa(String.fromCharCode.apply(null, ctBytes));
  var tamperedCt = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const tampered = { v: 1, iv: payload.iv, ct: tamperedCt };
  let threw = false;
  try {
    await crypto.decryptLetter(tampered, key);
  } catch (e) {
    threw = true;
    assert.strictEqual(e.message, 'Could not open this letter. The link may be incomplete.');
  }
  assert.ok(threw, 'must throw on tampered ciphertext');
});

check('malformed payload (missing fields) throws plain Error', async () => {
  const key = await crypto.generateKey();
  const badPayloads = [
    {},
    { v: 1 },
    { v: 1, iv: 'abc' },
    { v: 1, ct: 'abc' },
    { v: 2, iv: 'abc', ct: 'def' },
    null,
    'not an object',
  ];
  for (const bad of badPayloads) {
    let threw = false;
    try {
      await crypto.decryptLetter(bad, key);
    } catch (e) {
      threw = true;
      assert.strictEqual(e.message, 'Could not open this letter. The link may be incomplete.');
    }
    assert.ok(threw, 'must throw on malformed payload: ' + JSON.stringify(bad));
  }
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));