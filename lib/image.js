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

  var MAX_WIDTH = 640;            // longest width after resize
  var MAX_SOURCE_BYTES = 8 * 1024 * 1024; // 8 MB accept limit

  /* Constrain the image to a max width, preserving aspect ratio.
     Pure math — testable without a DOM. Returns { width, height }. */
  function computeResize(srcW, srcH, maxWidth) {
    var mw = maxWidth || MAX_WIDTH;
    var w = srcW, h = srcH;
    if (w > mw) {
      h = Math.round((h * mw) / w);
      w = mw;
    }
    return { width: w, height: h };
  }

  /* Decide whether a chosen file may be kept as a memory photo.
     Pure — returns { ok, reason }. */
  function acceptedImage(type, size, maxSize) {
    var cap = maxSize || MAX_SOURCE_BYTES;
    if (typeof type !== 'string' || type.indexOf('image/') !== 0) {
      return { ok: false, reason: 'Only photographic memories, please.' };
    }
    if (typeof size === 'number' && size > cap) {
      return { ok: false, reason: 'That image is too large (max 8 MB).' };
    }
    return { ok: true, reason: '' };
  }

  return {
    MAX_WIDTH: MAX_WIDTH,
    MAX_SOURCE_BYTES: MAX_SOURCE_BYTES,
    computeResize: computeResize,
    acceptedImage: acceptedImage,
  };
});
