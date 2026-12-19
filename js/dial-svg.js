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

  // The dial's date readout, e.g. "2026/12/18". Local getters only — this is
  // the device clock, never the Kathmandu postmark. Full four-digit year
  // first, then zero-padded month and day.
  function formatClockDate(date) {
    var m = String(date.getMonth() + 1);
    var d = String(date.getDate());
    if (m.length < 2) m = '0' + m;
    if (d.length < 2) d = '0' + d;
    return date.getFullYear() + '/' + m + '/' + d;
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

  // Build the three clock hands in one SVG group, pivoting at the exact dial
  // centre (200,200). N is the numerals-ring radius (150).
  //   hour   — spade hand, length ~0.58N, ~3px shaft, ~11px blade at ~70%,
  //            sharp tip, ~0.14N tail with a round counterpoise (cream)
  //   minute — moon-ring hand, length ~0.90N, ~2.2px shaft, a hollow ring
  //            (outer r~4.5px, 1.6px stroke) at ~72%, needle tip, ~0.16N tail
  //   second — hairline ember, length ~0.97N, ~1.2px, a filled dot r~3px at
  //            ~82%, tail ~0.24N ending in a counterweight circle r~4.2px
  // Each hand is its own <g> so its sub-parts rotate together; the boss
  // stays in the group but is never transformed, so it stays fixed at the
  // centre (a circle spun about its own centre is unchanged anyway).
  function buildClockHands() {
    var NS = 'http://www.w3.org/2000/svg';
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'dial-hands');

    function el(tag, attrs, parent) {
      var node = document.createElementNS(NS, tag);
      for (var k in attrs) node.setAttribute(k, attrs[k]);
      (parent || g).appendChild(node);
      return node;
    }

    // Hour: spade. Tip at y=113 (r=87 ≈ 0.58N), blade widest (half 5.5px)
    // at y=139 (r=61 ≈ 70% of the hand), shoulders at y=154, 3px shaft
    // through the pivot, tail to y=221 (~0.14N) with a round counterpoise.
    var hour = el('g', { 'class': 'dial-hand-hour' });
    el('polygon', {
      points: '200,113 205.5,139 201.5,154 201.5,221 198.5,221 198.5,154 194.5,139'
    }, hour);
    el('circle', {
      'class': 'dial-hand-hour-counter',
      cx: 200, cy: 221, r: 4
    }, hour);

    // Minute: needle with a hollow moon ring. Tip at y=65 (r=135 ≈ 0.90N),
    // ring centre at y=103 (r=97 ≈ 72%), tail to y=224 (~0.16N).
    var minute = el('g', { 'class': 'dial-hand-minute' });
    el('line', { x1: 200, y1: 224, x2: 200, y2: 65 }, minute);
    el('circle', {
      'class': 'dial-hand-minute-ring',
      cx: 200, cy: 103, r: 4.5
    }, minute);

    // Second: hairline with a filled dot and a counterweight. Tip at y=54.5
    // (r=145.5 ≈ 0.97N), dot at y=80.7 (r≈119 ≈ 82%), tail to y=236 (~0.24N).
    var second = el('g', { 'class': 'dial-hand-second' });
    el('line', { x1: 200, y1: 236, x2: 200, y2: 54.5 }, second);
    el('circle', {
      'class': 'dial-hand-second-dot',
      cx: 200, cy: 80.7, r: 3
    }, second);
    el('circle', {
      'class': 'dial-hand-second-counter',
      cx: 200, cy: 236, r: 4.2
    }, second);

    // Centre boss: brass ring with a darker 1px edge, ember dot, cream
    // specular highlight. Fixed — never rotated, so the hands pivot around
    // it and the highlight stays put at the upper-left.
    el('circle', { 'class': 'dial-boss', cx: 200, cy: 200, r: 9 });
    el('circle', { 'class': 'dial-boss-dot', cx: 200, cy: 200, r: 4 });
    el('circle', { 'class': 'dial-boss-hi', cx: 198.5, cy: 197.5, r: 1.4 });

    return {
      group: g,
      hour: hour,
      minute: minute,
      second: second,
      boss: g.querySelector('.dial-boss'),
      bossDot: g.querySelector('.dial-boss-dot'),
      bossHi: g.querySelector('.dial-boss-hi')
    };
  }

  // Live clock. Hands are aligned to the next whole-second boundary so the
  // second hand ticks instead of sweeping; rotation is cumulative, so no
  // hand ever spins backward or flies around across 12. A ~150ms ease is
  // applied only when the user does NOT prefer reduced motion; under
  // reduced motion the second hand stays visible and steps with no easing.
  // Pauses when the tab is hidden and resyncs immediately on visible.
  // The dial SVG stays aria-hidden.
  function initClockHands() {
    var handsEl = document.getElementById('dialHands');
    if (!handsEl) return;

    var hands = buildClockHands();
    handsEl.appendChild(hands.group);

    var mq = (typeof window !== 'undefined' && window.matchMedia)
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    var reduced = mq ? mq.matches : false;

    // Cumulative rotation per hand: total degrees since load, so the wrap
    // from ~359.9 back to 0 is applied as a forward +delta, never a
    // backward sweep.
    var last = clockAngles(new Date());
    var total = { hour: last.hour, minute: last.minute, second: last.second };

    function setHand(node, deg) {
      node.setAttribute('transform', 'rotate(' + deg + ' 200 200)');
    }

    function apply(nowAngles, animate) {
      ['hour', 'minute', 'second'].forEach(function (k) {
        var delta = nowAngles[k] - last[k];
        // Each step is < 360°, so any negative reading is a wrap past 0.
        if (delta < 0) delta += 360;
        total[k] += delta;
      });
      last = nowAngles;
      setHand(hands.hour, total.hour);
      setHand(hands.minute, total.minute);
      setHand(hands.second, total.second);

      if (!animate) {
        // No easing: strip any transition so the step is instant.
        hands.hour.style.transition = 'none';
        hands.minute.style.transition = 'none';
        hands.second.style.transition = 'none';
      } else {
        hands.hour.style.transition = 'transform 150ms ease';
        hands.minute.style.transition = 'transform 150ms ease';
        hands.second.style.transition = 'transform 150ms ease';
      }
    }

    function update() {
      var now = new Date();
      apply(clockAngles(now), !reduced);

      // Date readout: re-render only when the formatted string changes
      // (i.e. at local midnight), never every tick.
      var dateText = document.getElementById('dialDate');
      if (dateText) {
        var today = formatClockDate(now);
        if (dateText.textContent !== today) {
          dateText.textContent = today;
        }
      }
    }

    var rafId = 0;
    var timerId = 0;

    function stop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (timerId) { clearTimeout(timerId); timerId = 0; }
    }

    function frame() {
      update();
      // Schedule the next tick on the following whole-second boundary so
      // the timer never drifts.
      var now = Date.now();
      var delay = Math.max(0, (now + (1000 - (now % 1000))) - Date.now());
      timerId = setTimeout(function () {
        rafId = requestAnimationFrame(frame);
      }, delay);
    }

    function start() {
      stop();
      // Resync immediately: recompute from the live clock, no animation
      // for the resync tick itself.
      var a = clockAngles(new Date());
      ['hour', 'minute', 'second'].forEach(function (k) { total[k] = a[k]; });
      last = a;
      update();
      timerId = setTimeout(frame, 16);
    }

    if (mq && mq.addEventListener) {
      mq.addEventListener('change', function (e) {
        reduced = e.matches;
        stop();
        start();
      });
    }

    // Pause when the tab is hidden, resync on visible.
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
    var dateContainer = document.getElementById('dialDateSlot');
    if (!ticksContainer || !numeralsContainer) return;

    ticksContainer.innerHTML = generateTicksSVG();
    numeralsContainer.innerHTML = generateNumeralsSVG();

    // Date readout: an SVG <text> below the dial centre (~38% of the r=178
    // radius down, y=268), mono and tan, big enough to stay at least 12px
    // rendered at the smallest dial width. Re-rendered only when the date
    // string changes (local midnight).
    if (dateContainer) {
      var t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('id', 'dialDate');
      t.setAttribute('class', 'dial-date');
      t.setAttribute('x', '200');
      t.setAttribute('y', '268');
      t.setAttribute('text-anchor', 'middle');
      t.textContent = formatClockDate(new Date());
      dateContainer.appendChild(t);
    }

    // Date plaque: rounded rect below the centre, with fill from --dial-plaque
    // used for its background colour. Its size varies with dial diameter
    // but the default position is fixed at the default 400px viewBox scale.
    var plaque = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    plaque.setAttribute('class', 'dial-date-plaque');
    plaque.setAttribute('x', '180');
    plaque.setAttribute('y', '256');
    plaque.setAttribute('width', '40');
    plaque.setAttribute('height', '24');
    plaque.setAttribute('rx', '4');
    dateContainer.appendChild(plaque);

    initClockHands();
  }

  return {
    generateTicksSVG: generateTicksSVG,
    generateNumeralsSVG: generateNumeralsSVG,
    formatClockDate: formatClockDate,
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