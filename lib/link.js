/* ============================================================
   TIME CAPSULE — link helpers (pure, dependency-free)
   UMD module: loaded in the browser as a plain <script>
   (window.TCLink) and required by Node for its tests.
   No npm packages.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TCLink = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  /* ID format: 16–32 chars, URL-safe (A-Z a-z 0-9 _ -) */
  var ID_REGEX = /^[A-Za-z0-9_-]{16,32}$/;

  /* Build a share link: origin + "/#/l/" + id + "." + keyB64 */
  function buildLink(origin, id, keyB64) {
    // ensure origin has no trailing slash
    var o = String(origin).replace(/\/+$/, '');
    return o + '/#/l/' + id + '.' + keyB64;
  }

  /* Parse a hash like "#/l/id.key" -> { id, key } or null if malformed */
  function parseLink(hash) {
    var h = String(hash || '');
    // accept with or without leading #
    if (h.charAt(0) === '#') h = h.slice(1);
    // must start with /l/
    if (h.indexOf('/l/') !== 0) return null;
    var rest = h.slice(3); // after "/l/"
    var dot = rest.lastIndexOf('.');
    if (dot <= 0 || dot === rest.length - 1) return null;
    var id = rest.slice(0, dot);
    var key = rest.slice(dot + 1);
    if (!ID_REGEX.test(id)) return null;
    if (key === '') return null;
    return { id: id, key: key };
  }

  return {
    buildLink: buildLink,
    parseLink: parseLink,
    ID_REGEX: ID_REGEX,
  };
});