/* ============================================================
   TIME CAPSULE — sender-side delivery (pure, UMD, no packages)
   prepareSend({letter, dateStr, deps}) ->
     { ok:true, id, keyB64, unlockAt }   on success, or
     { ok:false, error:"plain message" }  on any failure.
   The server store only ever sees { id, unlockAt, iv, ct }.
   The letter key and the letter text never leave the browser.
   All heavy deps are injected so Node tests can drive it:
     deps = {
       store,      // { put(id, unlockAt, iv, ct) }
       crypto,     // { generateKey, exportKey, encryptLetter }
       link,       // { ID_REGEX }
       unlock,     // { dateToUnlockIso(dateStr) }
       randomBytes // -> Uint8Array(16)  (tests inject a fake)
       b64url      // (bytes) -> base64url string
       now         // ms epoch (tests inject a fixed value)
     }
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TCSend = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var MAX_CT_CHARS = 900000;
  var OVERSIZED_MSG = 'This letter is too large to send. Try a smaller photo.';
  var PAST_DATE_MSG = 'Pick a date that is still in the future.';

  // Asia/Kathmandu is UTC+05:45 (no DST). Tomorrow's 00:00 in KTM, as a
  // UTC ms epoch, is exactly `now + 20700000` ms.
  var KATHMANDU_OFFSET_MS = 20700000;

  function prepareSend(input) {
    var letter = input.letter;
    var dateStr = input.dateStr;
    var deps = input.deps || {};
    var store  = deps.store;
    var crypto = deps.crypto;
    var link   = deps.link;
    var unlock = deps.unlock;

    // 1. Validate the delivery date (must be tomorrow or later in KTM).
    var unlockAt;
    try {
      unlockAt = unlock.dateToUnlockIso(dateStr);
    } catch (e) {
      return { ok: false, error: PAST_DATE_MSG };
    }
    var nowMs = (typeof deps.now === 'number') ? deps.now : Date.now();
    if (new Date(unlockAt).getTime() < nowMs + KATHMANDU_OFFSET_MS) {
      return { ok: false, error: PAST_DATE_MSG };
    }

    // 2. Random 22-char base64url id (16 bytes) that passes the link id regex.
    var idBytes = deps.randomBytes(16);
    var id = deps.b64url(idBytes);
    if (!(link.ID_REGEX instanceof RegExp && link.ID_REGEX.test(id))) {
      return { ok: false, error: PAST_DATE_MSG };
    }

    // 3. Generate a key, encrypt the letter. Everything below runs on
    //    in-memory data only; nothing is written until store.put succeeds.
    var key, payload;
    return crypto.generateKey().then(function (k) {
      key = k;
      return crypto.exportKey(key);
    }).then(function (keyB64) {
      return crypto.encryptLetter(letter, key).then(function (p) {
        if (p.ct.length > MAX_CT_CHARS) {
          return { ok: false, error: OVERSIZED_MSG };
        }
        // 4. Hand the server ONLY scrambled, keyless fields.
        return store.put(id, unlockAt, p.iv, p.ct).then(function () {
          return { ok: true, id: id, keyB64: keyB64, unlockAt: unlockAt };
        });
      });
    }).catch(function (err) {
      // Server or crypto failure: surface the plain message, change nothing.
      return { ok: false, error: err && err.message ? err.message : 'Something went wrong sealing this letter.' };
    });
  }

  return { prepareSend: prepareSend };
});
