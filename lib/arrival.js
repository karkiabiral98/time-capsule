/* ============================================================
   TIME CAPSULE — recipient arrival helpers (pure, dependency-free)
   UMD module: loaded in the browser as a plain <script>
   (window.TCArrival) and required by Node for its tests.
   No npm packages.

   These are the small, testable pieces the Arrival view is built
   from: counting down to a letter's unlock time on the SERVER clock,
   formatting that countdown, guarding an enclosed photo, and the
   "delivered after N days" line.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TCArrival = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var DAY_MS = 86400000;
  var HOUR_MS = 3600000;
  var MIN_MS  = 60000;

  /* arrivalState — how much time is left before the letter unlocks.

     The countdown is anchored to the SERVER clock (serverNow / unlockAt,
     both from the server), NOT the visitor's device clock alone. We then
     subtract how long the visitor has already been watching
     (nowMs - receivedAtMs) so the number keeps ticking down while they
     stay on the page.

     remaining = (Date.parse(unlockAt) - Date.parse(serverNow))
                 - (nowMs - receivedAtMs)
     due       = remaining <= 0   (the letter may be fetched and decoded) */
  function arrivalState(input) {
    input = input || {};
    var receivedAtMs = input.receivedAtMs || 0;
    var nowMs = input.nowMs || 0;
    var msRemaining =
      (Date.parse(input.unlockAt) - Date.parse(input.serverNow)) -
      (nowMs - receivedAtMs);
    return {
      msRemaining: msRemaining,
      due: msRemaining <= 0,
    };
  }

  /* formatChronometer — a compact "412 d 06:21:09" countdown.
     The "N d" days part shows only when there is at least one full day;
     otherwise the string is just "HH:MM:SS". Hours/minutes/seconds are
     always two digits. Negative or non-finite values clamp to zero. */
  function formatChronometer(ms) {
    if (!isFinite(ms) || ms < 0) ms = 0;
    var totalSeconds = Math.floor(ms / 1000);
    var days = Math.floor(totalSeconds / (DAY_MS / 1000));
    var hours = Math.floor((totalSeconds % (DAY_MS / 1000)) / (HOUR_MS / 1000));
    var minutes = Math.floor((totalSeconds % (HOUR_MS / 1000)) / (MIN_MS / 1000));
    var seconds = totalSeconds % 60;
    function pad(n) { return String(n).length < 2 ? '0' + n : String(n); }
    var hms = pad(hours) + ':' + pad(minutes) + ':' + pad(seconds);
    return days > 0 ? days + ' d ' + hms : hms;
  }

  /* safePhotoSrc — an enclosed photo may only be a small, image-only
     data URL. Anything that does not match the exact base64 image
     pattern, or that is too large, returns null. This blocks
     javascript:, data:text/html, data:image/svg+xml, empty strings,
     non-strings, and over-long payloads. */
  var PHOTO_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
  var PHOTO_MAX_CHARS = 1000000;

  function safePhotoSrc(s) {
    if (typeof s !== 'string') return null;
    if (s.length === 0) return null;
    if (s.length > PHOTO_MAX_CHARS) return null;
    if (!PHOTO_RE.test(s)) return null;
    return s;
  }

  /* deliveredDays — whole days between when the letter was written and
     now, floored; never negative. */
  function deliveredDays(writtenAtIso, nowMs) {
    var ms = nowMs - Date.parse(writtenAtIso);
    if (!isFinite(ms) || ms < 0) return 0;
    return Math.floor(ms / DAY_MS);
  }

  return {
    arrivalState: arrivalState,
    formatChronometer: formatChronometer,
    safePhotoSrc: safePhotoSrc,
    deliveredDays: deliveredDays,
    DAY_MS: DAY_MS,
  };
});
