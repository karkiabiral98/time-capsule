/* ============================================================
   TIME CAPSULE — Hero dial SVG generation
   Builds the SVG ticks and numerals from dialNumeralPositions.
   Pure so it can be tested; runs in browser on DOMContentLoaded.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TimeCapsuleDialSVG = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  // Generate 60 minute ticks: every 6° from r=178 to r=171
  // Every 5th tick (30°) is longer: from r=178 to r=166
  function generateTicksSVG() {
    var out = [];
    for (var i = 0; i < 60; i++) {
      var theta = (i * 6 * Math.PI) / 180;
      var isLong = (i % 5 === 0);
      var r1 = 178;
      var r2 = isLong ? 166 : 171;
      var x1 = 200 + r1 * Math.sin(theta);
      var y1 = 200 - r1 * Math.cos(theta);
      var x2 = 200 + r2 * Math.sin(theta);
      var y2 = 200 - r2 * Math.cos(theta);
      var className = isLong ? 'dial-tick dial-tick-long' : 'dial-tick';
      out.push('<line class="' + className + '" x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" />');
    }
    return out.join('\n');
  }

  // Generate 12 Roman numerals at r=150 using dialNumeralPositions
  // Requires TimeCapsuleDialYears.dialNumeralPositions
  function generateNumeralsSVG() {
    if (typeof TimeCapsuleDialYears === 'undefined' || !TimeCapsuleDialYears.dialNumeralPositions) {
      return '';
    }
    var positions = TimeCapsuleDialYears.dialNumeralPositions(200, 200, 150);
    var out = [];
    for (var k = 0; k < 12; k++) {
      var p = positions[k];
      out.push('<text class="dial-numeral" x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '">' + p.label + '</text>');
    }
    return out.join('\n');
  }

  // Year caption, e.g. "2026–2031". Joins with an en dash (U+2013), which is in
  // the self-hosted fonts' latin subset. A right arrow (U+2192) is NOT in that
  // range, so it would fall back to the system font and could render as a
  // missing-glyph box (tofu) on some systems.
  function yearCaption(current, plusFive) {
    return String(current) + '–' + String(plusFive);
  }

  // Initialize the dial SVG in the browser
  function initDialSVG() {
    if (typeof document === 'undefined') return;
    var ticksContainer = document.getElementById('dialTicks');
    var numeralsContainer = document.getElementById('dialNumerals');
    var captionEl = document.querySelector('.dial__year-caption');
    if (!ticksContainer || !numeralsContainer) return;

    ticksContainer.innerHTML = generateTicksSVG();
    numeralsContainer.innerHTML = generateNumeralsSVG();

    // Set year caption: "2026–2031" (current year to current year + 5)
    if (captionEl && typeof TimeCapsuleDialYears !== 'undefined' && TimeCapsuleDialYears.dialYears) {
      var years = TimeCapsuleDialYears.dialYears(new Date());
      captionEl.textContent = yearCaption(years.current, years.plusFive);
    }
  }

  return {
    generateTicksSVG: generateTicksSVG,
    generateNumeralsSVG: generateNumeralsSVG,
    yearCaption: yearCaption,
    initDialSVG: initDialSVG
  };
});

/* ---------------- Browser wiring (no-op in Node) ---------------- */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    if (typeof TimeCapsuleDialSVG !== 'undefined') {
      TimeCapsuleDialSVG.initDialSVG();
    }
  });
}