/* ============================================================
   TIME CAPSULE — image helpers (pure, dependency-free)
   UMD module: loaded in the browser as a plain <script>
   (window.TCImage) and required by Node for its tests.
   No npm packages.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TCImage = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var MAX_LONG_EDGE = 1200;         // longest edge after resize
  var MAX_SOURCE_BYTES = 8 * 1024 * 1024; // 8 MB accept limit
  var MAX_COMPRESSED_BYTES = 250 * 1024;  // 250 KB cap after compression

  /* Constrain the image so its longest edge is at most longEdge,
     preserving aspect ratio. Pure math — testable without a DOM.
     Returns { width, height }. */
  function computeResize(srcW, srcH, longEdge) {
    var le = longEdge || MAX_LONG_EDGE;
    var w = srcW, h = srcH;
    var longest = Math.max(w, h);
    if (longest > le) {
      var scale = le / longest;
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }
    return { width: w, height: h };
  }

  /* Estimate the decoded byte size of a data URL. The base64
     segment is ~4 chars per 3 bytes; '=' padding is counted
     out. Pure — testable without a DOM. */
  function encodedImageBytes(dataUrl) {
    if (typeof dataUrl !== 'string') return 0;
    var i = dataUrl.indexOf(',');
    var b64 = i === -1 ? dataUrl : dataUrl.slice(i + 1);
    var pad = 0;
    while (pad < b64.length && b64.charAt(b64.length - 1 - pad) === '=') pad++;
    return Math.ceil(((b64.length - pad) * 3) / 4);
  }

  /* Decide whether a compressed data URL stays under the keep limit.
     Pure — returns { ok, bytes, reason }. */
  function fitsWithinLimit(dataUrl, cap) {
    var c = cap || MAX_COMPRESSED_BYTES;
    var bytes = encodedImageBytes(dataUrl);
    if (bytes > c) {
      return { ok: false, bytes: bytes,
               reason: 'That photograph is still too large even after we make it smaller (over 250 KB).' };
    }
    return { ok: true, bytes: bytes, reason: '' };
  }

  /* Decide whether a chosen file may be kept as a memory photo.
     Pure — returns { ok, reason }. */
  function acceptedImage(type, size, maxSize) {
    var cap = maxSize || MAX_SOURCE_BYTES;
    if (typeof type !== 'string' || type.indexOf('image/') !== 0) {
      return { ok: false, reason: 'Only photographic memories, please.' };
    }
    if (typeof size === 'number' && size > cap) {
      return { ok: false, reason: 'That image is too large to open (max 8 MB).' };
    }
    return { ok: true, reason: '' };
  }

  return {
    MAX_LONG_EDGE: MAX_LONG_EDGE,
    MAX_SOURCE_BYTES: MAX_SOURCE_BYTES,
    MAX_COMPRESSED_BYTES: MAX_COMPRESSED_BYTES,
    computeResize: computeResize,
    encodedImageBytes: encodedImageBytes,
    fitsWithinLimit: fitsWithinLimit,
    acceptedImage: acceptedImage,
  };
});
