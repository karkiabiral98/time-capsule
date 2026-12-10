/* ============================================================
   TIME CAPSULE — theme toggle (dusk / dawn)
   Loaded in <head> so the right theme is set before paint
   (no flash). Pure helpers are CommonJS so node tests can
   require this file without a browser; the browser wiring
   below runs only when document exists.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TimeCapsuleTheme = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  var STORAGE_KEY = 'timeCapsuleTheme';

  // Only 'dark' or 'light' are valid; anything else (null, '',
  // junk) is treated as "no saved choice".
  function normalizeTheme(value) {
    if (value === 'dark' || value === 'light') return value;
    return null;
  }

  // Decide which theme to show. A saved choice wins; otherwise
  // fall back to the system setting, and dark when the system
  // has no preference (or no system at all, e.g. Node).
  function resolve(stored, systemLight) {
    var saved = normalizeTheme(stored);
    if (saved) return saved;
    return systemLight ? 'light' : 'dark';
  }

  // The other theme, for the toggle button.
  function nextTheme(current) {
    return current === 'light' ? 'dark' : 'light';
  }

  // localStorage can throw (private mode, blocked). Wrap it.
  function readStored() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      return null;
    }
  }

  function writeStored(theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch (err) {
      // Ignore — theme still applies for this visit.
    }
  }

  // Apply a theme to <html> before the first paint.
  function applyTheme(theme) {
    var t = normalizeTheme(theme) || 'dark';
    document.documentElement.setAttribute('data-theme', t);
    return t;
  }

  // Does the visitor's system prefer light? Guarded so it works
  // in Node (returns false -> dark, matching a no-preference).
  function systemPrefersLight() {
    try {
      return window.matchMedia('(prefers-color-scheme: light)').matches;
    } catch (err) {
      return false;
    }
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    normalizeTheme: normalizeTheme,
    resolve: resolve,
    nextTheme: nextTheme,
    readStored: readStored,
    writeStored: writeStored,
    applyTheme: applyTheme,
    systemPrefersLight: systemPrefersLight
  };
});

/* ---------------- Browser wiring (no-op in Node) ---------------- */
if (typeof document !== 'undefined') {
  var tcTheme = (typeof window !== 'undefined' && window.TimeCapsuleTheme) ? window.TimeCapsuleTheme : null;
  if (tcTheme && !document.documentElement.hasAttribute('data-theme')) {
    // Set the theme as early as possible to avoid a flash.
    tcTheme.applyTheme(tcTheme.resolve(tcTheme.readStored(), tcTheme.systemPrefersLight()));
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!tcTheme) return;
    var btn = document.getElementById('themeToggle');
    if (!btn) return;

    function syncAria() {
      var current = document.documentElement.getAttribute('data-theme');
      // aria-pressed true means the light theme is ON.
      btn.setAttribute('aria-pressed', current === 'light' ? 'true' : 'false');
      // Label names the theme the click switches TO.
      btn.setAttribute('aria-label', current === 'light' ? 'Switch to Night theme' : 'Switch to Day theme');
    }

    syncAria();

    btn.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme');
      var next = tcTheme.nextTheme(current === 'light' ? 'light' : 'dark');
      tcTheme.applyTheme(next);
      tcTheme.writeStored(next);
      syncAria();
    });
  });
}
