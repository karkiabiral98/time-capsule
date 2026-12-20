/* Time Capsule - dynamic header height.
   Measures the sticky header's rendered height and exposes it as --header-h
   on :root. Safe to load in <head>: the header is looked up lazily, so it
   works even if the header does not exist yet when this script runs. */
(function () {
  'use strict';

  var root = document.documentElement;
  var fallback = 72; // px
  var header = null;
  var observing = false;

  function getHeader() {
    if (!header) header = document.querySelector('.site-header');
    return header;
  }

  function measure() {
    var el = getHeader();
    if (!el) return fallback;
    var h = el.offsetHeight;
    // Guard against 0 (not rendered yet) or absurd values
    if (!h || h < 40 || h > 200) return fallback;
    return h;
  }

  function observe() {
    var el = getHeader();
    if (observing || !el || !window.ResizeObserver) return;
    observing = true;
    new ResizeObserver(apply).observe(el);
  }

  function apply() {
    root.style.setProperty('--header-h', measure() + 'px');
    observe();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
  window.addEventListener('load', apply);
  window.addEventListener('resize', apply, { passive: true });

  // Expose for tests / debugging
  window.TimeCapsuleHeaderHeight = {
    measure: measure,
    apply: apply,
    getFallback: function () { return fallback; }
  };
})();
