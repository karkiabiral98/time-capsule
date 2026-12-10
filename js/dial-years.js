/* ============================================================
   TIME CAPSULE — dial years helper (pure, UMD)
   The hero dial shows "current year → current + 5", the two
   ends of the letter's journey (write it now, open it in five).
   Pure so a Node test can require this file without a browser;
   the browser wiring below runs only when document exists.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TimeCapsuleDialYears = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  // Returns { current, plusFive } for the given Date.
  // Pass no argument (or one without getFullYear) to use "now".
  function dialYears(now) {
    var y = (now && typeof now.getFullYear === 'function')
      ? now.getFullYear()
      : new Date().getFullYear();
    return { current: y, plusFive: y + 5 };
  }

  // CSS custom properties the dial's ::before / ::after read,
  // so the year can change without touching the markup.
  function cssVars(years) {
    return {
      '--year-current': String(years.current),
      '--year-target':  String(years.plusFive)
    };
  }

  // Clock-dial positions for the twelve Roman numerals, in clockwise
  // order starting at the top (XII). Same math the CSS bakes in:
  //   x = cx + r*sin(theta),  y = cy - r*cos(theta),  theta = hour*30deg
  // XII at top, III straight right, VI straight down, IX straight left.
  // Returns 12 { label, x, y, hour } objects.
  function dialNumeralPositions(cx, cy, r) {
    var labels = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    var out = [];
    for (var k = 0; k < 12; k++) {
      var theta = (k * 30 * Math.PI) / 180;
      out.push({
        label: labels[k],
        hour:  (k === 0) ? 12 : k,
        x:     cx + r * Math.sin(theta),
        y:     cy - r * Math.cos(theta)
      });
    }
    return out;
  }

  return {
    dialYears: dialYears,
    cssVars: cssVars,
    dialNumeralPositions: dialNumeralPositions
  };
});

/* ---------------- Browser wiring (no-op in Node) ---------------- */
if (typeof document !== 'undefined') {
  var dialYears = (typeof window !== 'undefined' && window.TimeCapsuleDialYears)
    ? window.TimeCapsuleDialYears
    : null;

  document.addEventListener('DOMContentLoaded', function () {
    if (!dialYears) return;
    var label = document.querySelector('.dial__year-label');
    if (!label) return;
    var vars = dialYears.cssVars(dialYears.dialYears(new Date()));
    var owner = label.parentElement || label;
    Object.keys(vars).forEach(function (k) {
      owner.style.setProperty(k, vars[k]);
    });
  });
}
