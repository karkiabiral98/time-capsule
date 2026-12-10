/* ============================================================
   TIME CAPSULE — crypto helpers (pure, dependency-free)
   UMD module: loaded in the browser as a plain <script>
   (window.TCCrypto) and required by Node for its tests.
   No npm packages. Uses globalThis.crypto.subtle.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TCCrypto = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var KEY_ALGORITHM = { name: 'AES-GCM', length: 256 };
  var IV_LENGTH = 12; // bytes, recommended for GCM

  /* base64url encode/decode — no = padding.
     Chunks the fromCharCode call so large payloads (photo-backed letters)
     do not overflow the call stack. */
  function toBase64Url(bytes) {
    var u8 = new Uint8Array(bytes);
    var CHUNK = 0x8000;
    var parts = [];
    for (var i = 0; i < u8.length; i += CHUNK) {
      parts.push(String.fromCharCode.apply(null, u8.subarray(i, i + CHUNK)));
    }
    var b64 = btoa(parts.join(''));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  }

  function fromBase64Url(str) {
    var b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    // add padding back
    var pad = (4 - (b64.length % 4)) % 4;
    b64 += '='.repeat(pad);
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  /* Generate a random 256-bit AES-GCM key */
  async function generateKey() {
    var key = await globalThis.crypto.subtle.generateKey(KEY_ALGORITHM, true, ['encrypt', 'decrypt']);
    return key;
  }

  /* Generate n random bytes (Web Crypto, safe in the browser and Node 18+) */
  function randomBytes(n) {
    return globalThis.crypto.getRandomValues(new Uint8Array(n));
  }

  /* Export key to base64url string (for the share link fragment) */
  async function exportKey(key) {
    var raw = await globalThis.crypto.subtle.exportKey('raw', key);
    return toBase64Url(raw);
  }

  /* Import base64url string back to a CryptoKey */
  async function importKey(b64url) {
    var raw = fromBase64Url(b64url);
    var key = await globalThis.crypto.subtle.importKey('raw', raw, KEY_ALGORITHM, false, ['encrypt', 'decrypt']);
    return key;
  }

  /* Encrypt a letter object: {v:1, iv:base64url, ct:base64url} */
  async function encryptLetter(letterObject, key) {
    var iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    var data = new TextEncoder().encode(JSON.stringify(letterObject));
    var ct = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, data);
    return {
      v: 1,
      iv: toBase64Url(iv),
      ct: toBase64Url(ct)
    };
  }

  /* Decrypt {v, iv, ct} back to a letter object. Wrong key/tamper throws plain Error. */
  async function decryptLetter(payload, key) {
    if (!payload || typeof payload !== 'object' || payload.v !== 1 || !payload.iv || !payload.ct) {
      throw new Error('Could not open this letter. The link may be incomplete.');
    }
    try {
      var iv = fromBase64Url(payload.iv);
      var ct = fromBase64Url(payload.ct);
      var data = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct);
      var text = new TextDecoder().decode(data);
      return JSON.parse(text);
    } catch (e) {
      throw new Error('Could not open this letter. The link may be incomplete.');
    }
  }

  return {
    generateKey: generateKey,
    exportKey: exportKey,
    importKey: importKey,
    encryptLetter: encryptLetter,
    decryptLetter: decryptLetter,
    randomBytes: randomBytes,
    toBase64Url: toBase64Url,
  };
});