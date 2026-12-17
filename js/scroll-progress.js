/* ============================================================
   TIME CAPSULE — sticky-header scroll progress
   Fills .scroll-progress__fill across the top of the header as the
   page scrolls. A thin ember line: 0% at the top, 100% at the very
   bottom of the scroll. Under prefers-reduced-motion the line is
   left at 0 (static) so nothing moves on its own.
   Browser-only; no-op under Node.
   ============================================================ */
(function () {
  if (typeof document === 'undefined') return;

  function init() {
    var fill = document.querySelector('.scroll-progress__fill');
    if (!fill) return;

    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    function reduced() {
      return mq.matches;
    }

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0;
      if (reduced()) p = 0;
      fill.style.width = (p * 100) + '%';
    }

    // Only repaint on rAF so we don't thrash during a scroll burst.
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        update();
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
    }

    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
