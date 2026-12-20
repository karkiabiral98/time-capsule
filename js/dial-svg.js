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

  // Build the three clock hands in one SVG group. Each hand is a <g>
  // pivoting at the exact dial centre, drawn in the 400x400 viewBox with the
  // hand pointing UP (negative y) and positioned by
  // transform="translate(200 200) rotate(angle)".
  //   hour   — ancient dagger/spade: a curved shaft that swells to a blade,
  //            tip at r=88 (clear of the numerals at r=150), a short tail
  //            through the pivot, and a small counterweight bead.
  //   minute — needle with a hollow ring: sharp tip at r=134, a hollow ring
  //            at r=95.5, a straight shaft, a short tail, a small bead.
  //   second — hairline ember: a straight line from r=38 tail to r=138 tip,
  //            a bead near the tip and a counterweight on the tail.
  // The centre boss is drawn AFTER the hands so it covers the pivot.
  // No drop shadows or filters on any hand — they rotate.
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
    function num(n) { return String(n); }

    // Hour: ancient dagger. Curved shaft swelling to a blade, tip at r=88.
    var hour = el('g', {
      'class': 'dial-hand-hour',
      transform: 'translate(200 200) rotate(0)'
    });
    el('path', {
      'class': 'dial-hand-hour-blade',
      d: 'M0,-88 C2.5,-80 6.5,-70 6.5,-58 C6.5,-50 3.2,-44 1.5,-40 L1.5,10 L-1.5,10 L-1.5,-40 C-3.2,-44 -6.5,-50 -6.5,-58 C-6.5,-70 -2.5,-80 0,-88 Z'
    }, hour);
    el('circle', {
      'class': 'dial-hand-hour-counter',
      cx: num(0), cy: num(14), r: num(3.4)
    }, hour);

    // Minute: needle with a hollow ring. Tip at r=134.
    var minute = el('g', {
      'class': 'dial-hand-minute',
      transform: 'translate(200 200) rotate(0)'
    });
    el('path', {
      'class': 'dial-hand-minute-needle',
      d: 'M0,-134 L1.3,-100.6 L-1.3,-100.6 Z'
    }, minute);
    el('circle', {
      'class': 'dial-hand-minute-ring',
      cx: num(0), cy: num(-95.5), r: num(4.7)
    }, minute);
    el('path', {
      'class': 'dial-hand-minute-shaft',
      d: 'M1.5,12 L1.5,-90.8 L-1.5,-90.8 L-1.5,12 Z'
    }, minute);
    el('circle', {
      'class': 'dial-hand-minute-tail',
      cx: num(0), cy: num(15), r: num(2.6)
    }, minute);

    // Second: hairline ember with a bead and a counterweight.
    var second = el('g', {
      'class': 'dial-hand-second',
      transform: 'translate(200 200) rotate(0)'
    });
    el('line', {
      'class': 'dial-hand-second-line',
      x1: num(0), y1: num(38), x2: num(0), y2: num(-138)
    }, second);
    el('circle', {
      'class': 'dial-hand-second-bead',
      cx: num(0), cy: num(-112), r: num(3)
    }, second);
    el('circle', {
      'class': 'dial-hand-second-counter',
      cx: num(0), cy: num(34), r: num(4.4)
    }, second);

    // Centre boss: a brass disc with a dark 1px edge, an ember heart and a
    // tiny cream glint. Fixed — never rotated — so it stays put on top of
    // the pivoting hands. Local frame: the boss is centred at the pivot.
    var boss = el('g', { 'class': 'dial-boss-group', transform: 'translate(200 200)' });
    el('circle', { 'class': 'dial-boss', cx: num(0), cy: num(0), r: num(9) }, boss);
    el('circle', { 'class': 'dial-boss-dot', cx: num(0), cy: num(0), r: num(4.2) }, boss);
    el('circle', { 'class': 'dial-boss-hi', cx: num(-1.4), cy: num(-1.4), r: num(1.3) }, boss);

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
  // hand ever spins backward or flies around across 12 (the wrap from
  // ~359.9 back to 0 is applied as a forward +delta). The second hand takes
  // a short ~240ms ease-out step with a tiny overshoot unless the user
  // prefers reduced motion, where it stays visible and steps with no
  // easing. Hour and minute snap instantly. Pauses when the tab is hidden
  // and resyncs immediately on visible. The dial SVG stays aria-hidden.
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
      node.setAttribute('transform', 'translate(200 200) rotate(' + deg + ')');
    }

    function apply(nowAngles, animate) {
      ['hour', 'minute', 'second'].forEach(function (k) {
        var delta = nowAngles[k] - last[k];
        // Each step is < 360°, so any negative reading is a wrap past 0.
        if (delta < 0) delta += 360;
        total[k] += delta;
      });
      last = nowAngles;
      // Hour and minute snap to their new position with no easing.
      setHand(hands.hour, total.hour);
      setHand(hands.minute, total.minute);
      // The second hand steps: a short ease-out with a tiny overshoot,
      // driven by a CSS transition on the group's transform. Under reduced
      // motion the transition is stripped so the step is instant.
      if (animate) {
        hands.second.style.transition =
          'transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)';
        // Clear the transition when the step finishes so the resting pose is
        // exact and the next step starts from a clean state.
        var done = function (e) {
          if (e.propertyName !== 'transform') return;
          hands.second.style.transition = 'none';
          hands.second.removeEventListener('transitionend', done);
        };
        hands.second.addEventListener('transitionend', done);
      } else {
        hands.second.style.transition = 'none';
      }
      setHand(hands.second, total.second);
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

    // Date readout: an SVG <text> below the dial centre, centred at
    // x=200 y=267, re-rendered only when the date string changes (local
    // midnight). The plaque itself is static markup in index.html
    // (.dial-date-plaque); the text is appended after it so it paints on
    // top.
    if (dateContainer) {
      var t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('id', 'dialDate');
      t.setAttribute('class', 'dial-date');
      t.setAttribute('x', '200');
      t.setAttribute('y', '267');
      t.setAttribute('text-anchor', 'middle');
      t.textContent = formatClockDate(new Date());
      dateContainer.appendChild(t);
    }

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