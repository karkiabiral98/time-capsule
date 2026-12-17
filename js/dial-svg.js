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

  // Pure clock-angle math. All local getters — this is a live device clock,
  // NOT the Kathmandu postmark (which lives elsewhere and must stay put).
  // Returns degrees from 12 o'clock, clockwise, for each hand.
  //   second = (s + ms/1000) * 6
  //   minute = (m + s/60) * 6
  //   hour   = ((h % 12) + m/60 + s/3600) * 30
  function clockAngles(date) {
    var h = date.getHours() % 12;
    var m = date.getMinutes();
    var s = date.getSeconds() + date.getMilliseconds() / 1000;
    // Raw getters; each hand folds in the smaller ones:
    //   second = (s + ms/1000) * 6
    //   minute = (m + s/60) * 6
    //   hour   = ((h) + m/60 + s/3600) * 30
    return {
      hour: (h + m / 60 + s / 3600) * 30,
      minute: (m + s / 60) * 6,
      second: s * 6
    };
  }

  // Build the three clock hands as SVG <line> elements, centred on the
  // dial hub (200,200). Each points UP (12 o'clock) at 0deg and is rotated
  // about the hub, so they are drawn behind the envelope (only tips show).
  // Tapered: the hour and minute hands shorten toward the hub via two
  // segments; the second hand is a single thin line.
  function buildClockHands() {
    var NS = 'http://www.w3.org/2000/svg';
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'dial-hands');

    function line(cls, x1, y1, x2, y2) {
      var l = document.createElementNS(NS, 'line');
      l.setAttribute('class', cls);
      l.setAttribute('x1', x1);
      l.setAttribute('y1', y1);
      l.setAttribute('x2', x2);
      l.setAttribute('y2', y2);
      g.appendChild(l);
      return l;
    }

    // Hour hand: short, stout. Hub -> out to r=84 (tip just past the
    // envelope edge so it reads as the shortest, steadiest hand).
    var hour = line('dial-hand-hour', 200, 200, 200, 116);
    // Minute hand: thin, longer. Hub -> out to r=104.
    var minute = line('dial-hand-minute', 200, 200, 200, 96);
    // Second hand: a thin line, the longest, with a small counterweight tail.
    var second = line('dial-hand-second', 200, 214, 200, 84);

    // A tiny hub cap so the three lines read as one pivot.
    var cap = document.createElementNS(NS, 'circle');
    cap.setAttribute('class', 'dial-hand-cap');
    cap.setAttribute('cx', '200');
    cap.setAttribute('cy', '200');
    cap.setAttribute('r', '4');
    g.appendChild(cap);

    return {
      group: g,
      hour: hour,
      minute: minute,
      second: second
    };
  }

  // Live clock. Hands are aligned to the next whole-second boundary so the
  // second hand ticks instead of sweeping smoothly; it never jumps backward.
  // Under prefers-reduced-motion the second hand is hidden and the other two
  // update once a minute. The dial SVG stays aria-hidden.
  function initClockHands() {
    var handsEl = document.getElementById('dialHands');
    if (!handsEl) return;

    var hands = buildClockHands();
    handsEl.appendChild(hands.group);

    var reduced = false;
    var mq = (typeof window !== 'undefined' && window.matchMedia)
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    if (mq) {
      reduced = mq.matches;
      if (mq.addEventListener) {
        mq.addEventListener('change', function (e) {
          reduced = e.matches;
          if (reduced) {
            stop();
            applyHands(clockAngles(new Date()), true);
          } else {
            start();
          }
        });
      }
    }

    function applyHands(angles, hideSecond) {
      hands.hour.setAttribute('transform', 'rotate(' + angles.hour + ' 200 200)');
      hands.minute.setAttribute('transform', 'rotate(' + angles.minute + ' 200 200)');
      hands.second.style.display = hideSecond ? 'none' : '';
      if (!hideSecond) {
        hands.second.setAttribute('transform', 'rotate(' + angles.second + ' 200 200)');
      }
    }

    var rafId = 0;
    var timerId = 0;
    var running = false;

    function stop() {
      running = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (timerId) { clearInterval(timerId); timerId = 0; }
    }

    function frame() {
      var now = new Date();
      applyHands(clockAngles(now), false);
      // Schedule the next tick on the following whole-second boundary.
      var next = now.getTime() + (1000 - (now.getTime() % 1000));
      var delay = Math.max(0, next - Date.now());
      timerId = setTimeout(function () {
        rafId = requestAnimationFrame(frame);
      }, delay);
    }

    function start() {
      stop();
      if (reduced) {
        // Reduced motion: hide the second hand, refresh hourly/minutely each minute.
        applyHands(clockAngles(new Date()), true);
        timerId = setInterval(function () {
          applyHands(clockAngles(new Date()), true);
        }, 30000);
        running = true;
        return;
      }
      frame();
      running = true;
    }

    // Pause when the tab is hidden, resync on visible (no backward jump).
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    });

    start();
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

    initClockHands();
  }

  return {
    generateTicksSVG: generateTicksSVG,
    generateNumeralsSVG: generateNumeralsSVG,
    yearCaption: yearCaption,
    clockAngles: clockAngles,
    buildClockHands: buildClockHands,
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