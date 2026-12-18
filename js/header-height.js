/* ============================================================
   TIME CAPSULE — Dynamic header height
   Measures the sticky header's actual rendered height and exposes
   it as --header-h on :root. Updates on load, resize, and via
   ResizeObserver so it stays accurate when the nav wraps or font
   size changes. Falls back to 72px if measurement fails.
   ============================================================ */
(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  var root = document.documentElement;
  var fallback = 72; // px — matches old static token

  function measure() {
    if (!header) return fallback;
    var h = header.offsetHeight;
    // Guard against 0 (element not rendered yet) or absurd values
    if (!h || h < 40 || h > 200) return fallback;
    return h;
  }

  function apply() {
    var h = measure();
    root.style.setProperty('--header-h', h + 'px');
  }

  // Initial measurement (after layout)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }

  // Re-measure on viewport resize (nav may wrap)
  window.addEventListener('resize', apply, { passive: true });

  // Re-measure when the header's own layout changes
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(apply);
    ro.observe(header);
  }

  // Expose for tests / debugging
  window.TimeCapsuleHeaderHeight = {
    measure: measure,
    apply: apply,
    getFallback: function () { return fallback; }
  };
})();