/* ============================================================
   TIME CAPSULE — timeline-node helper (pure, UMD)
   Maps the letters' openDates (plus today) onto the vault's
   vertical TIMELINE rail: each letter becomes a node at a
   position 0–1 along the rail, with a state flag.
   Pure so a Node test can require this file without a browser;
   the browser wiring below runs only when document exists.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TimeCapsuleTimelineNode = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {

  // A letter is anything with an openDate string ("YYYY-MM-DD").
  // Returns a sorted list of node descriptors for the rail.
  //
  // Each node:
  //   { date, label, pos, state }
  //   - pos:  0 (top of rail) to 1 (bottom of rail), clamped.
  //   - state: 'past' | 'today' | 'future' compared with `today`.
  //
  // The rail spans from the earliest openDate to the latest, so
  // nodes spread across it instead of piling at one edge.
  // A single letter gets the middle of the rail.
  function buildNodes(letters, today) {
    var now = today && today.getTime ? today : new Date();
    var todayStr = dateStr(now);
    var valid = (letters || [])
      .filter(function (l) { return l && typeof l.openDate === 'string' && l.openDate; })
      .map(function (l) { return l.openDate; });

    if (valid.length === 0) return [];

    var times = valid.map(function (d) { return dateMs(d); })
      .filter(function (t) { return !isNaN(t); });
    if (times.length === 0) return [];

    var min = Math.min.apply(null, times);
    var max = Math.max.apply(null, times);
    var span = max - min;

    // Calendar days only: a node is "today" when its date part
    // equals today's date part (ignoring the clock).
    return valid
      .filter(function (d, i, arr) { return arr.indexOf(d) === i; }) // dedupe
      .map(function (d) {
        var t = dateMs(d);
        var pos = span === 0 ? 0.5 : (t - min) / span;
        if (pos < 0) pos = 0;
        if (pos > 1) pos = 1;
        var state = d === todayStr ? 'today' : (t < dayStart(now) ? 'past' : 'future');
        return { date: d, label: d, pos: pos, state: state };
      })
      .sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
  }

  // Render node descriptors as .vault__timeline-node elements.
  // The caller owns the rail element; this just returns the
  // nodes so the caller can append them.
  function renderNodes(nodes) {
    return nodes.map(function (n) {
      var el = document.createElement('div');
      el.className = 'vault__timeline-node is-visible ' + n.state;
      el.dataset.date = n.date;
      el.style.top = (n.pos * 100).toFixed(2) + '%';
      return el;
    });
  }

  // ---- date utilities (pure) ----

  function dateStr(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function dayStart(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return x.getTime();
  }

  // "YYYY-MM-DD" -> ms at local midnight. Returns NaN when the
  // shape is wrong, so callers can filter bad rows.
  function dateMs(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return NaN;
    return new Date(+m[1], +m[2] - 1, +m[3]).getTime();
  }

  return {
    buildNodes: buildNodes,
    renderNodes: renderNodes
  };
});
