/* ============================================================
   TIME CAPSULE — WCAG contrast check (no packages)
     node tools/contrast-check.js
   Reads the resolved token pairs for both themes and prints a
   WCAG table with the contrast ratio and a PASS/FAIL mark.
   Body text needs 4.5:1 (7:1 for day theme body per brief);
   large/UI text needs 3.0:1.

   The values below mirror css/tokens.css. If you change a
   token, update it here and re-run so the table stays honest.
   ============================================================ */
'use strict';

// Resolved token values per theme (warm palette, no navy/teal).
// Night default (:root); [data-theme="light"] overrides.
// --accent resolves to --ember; --on-accent to --bg (night) or
// --sheet (day), so their resolved hex values are written below.
var themes = {
  night: {
    bg:        '#15110D',
    surface:   '#181310',
    text:      '#EFE4CC',
    'text-soft': '#98866E',
    line:      '#98866E',
    sheet:     '#F2E8D2',
    'sheet-ink':    '#1C1712',
    'sheet-ink-soft': '#4A4034',
    brass:     '#C9A25A',
    ember:     '#E0552B',
    accent:    '#E0552B',   // = --ember
    'on-accent': '#15110D'  // = --bg
  },
  day: {
    bg:        '#DCCFB4',
    surface:   '#E8DDC4',
    text:      '#1C1712',
    'text-soft': '#3D342A',
    line:      '#6B5A45',
    sheet:     '#FAF4E4',
    'sheet-ink':    '#1C1712',
    'sheet-ink-soft': '#3D342A',
    brass:     '#7A5A20',
    ember:     '#9A3812',
    accent:    '#9A3812',   // = --ember
    'on-accent': '#FAF4E4'  // = --sheet
  }
};

// Each pair the brief asks us to check, with the level it must meet.
// "large" = headings/large text / non-text (3.0:1); "body" = running
// text (4.5:1, 7:1 for day theme body per brief).
function pairs(t, themeName) {
  // Day theme body text target is AAA 7:1
  var bodyNeed = (themeName === 'day') ? 7.0 : 4.5;
  return [
    { name: 'text on bg',              fg: t.text,           bg: t.bg,        need: bodyNeed, level: 'body' },
    { name: 'text-soft on bg',          fg: t['text-soft'],   bg: t.bg,        need: bodyNeed, level: 'body' },
    { name: 'text-soft on surface',     fg: t['text-soft'],   bg: t.surface,   need: bodyNeed, level: 'body' },
    { name: 'footer text on bg',        fg: t['text-soft'],   bg: t.bg,        need: bodyNeed, level: 'body' },
    { name: 'sheet-ink-soft on sheet',  fg: t['sheet-ink-soft'], bg: t.sheet, need: 3.0, level: 'large' },
    { name: 'sheet-ink-soft on sheet (body)', fg: t['sheet-ink-soft'], bg: t.sheet, need: 4.5, level: 'body' },
    { name: 'ember on bg (links)',      fg: t.ember,          bg: t.bg,        need: 4.5, level: 'body' },
    { name: 'on-accent on accent',       fg: t['on-accent'],   bg: t.accent,    need: 4.5, level: 'body' },
    { name: 'line vs bg (non-text)',     fg: t.line,           bg: t.bg,        need: 3.0, level: 'large' }
  ];
}

function hexToRgb(hex) {
  var h = hex.replace('#', '');
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16)
  ];
}

// WCAG relative luminance.
function luminance(hex) {
  var rgb = hexToRgb(hex).map(function (v) {
    var c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrastRatio(hex1, hex2) {
  var l1 = luminance(hex1);
  var l2 = luminance(hex2);
  var lighter = Math.max(l1, l2);
  var darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ---- Print the raw table ----
var allPass = true;

for (var name in themes) {
  var t = themes[name];
  console.log('');
  console.log('=== theme: ' + name + ' ===');
  console.log(
    'pair'.padEnd(24) +
    'fg'.padEnd(9) + 'bg'.padEnd(9) +
    'ratio'.padEnd(8) +
    'need'.padEnd(6) + 'level'.padEnd(7) + 'result'
  );
  pairs(t).forEach(function (p) {
    var ratio = contrastRatio(p.fg, p.bg);
    var pass = ratio >= p.need;
    if (!pass) allPass = false;
    console.log(
      p.name.padEnd(24) +
      p.fg.padEnd(9) + p.bg.padEnd(9) +
      ratio.toFixed(2).padEnd(8) +
      p.need.toFixed(1).padEnd(6) + p.level.padEnd(7) +
      (pass ? 'PASS' : 'FAIL')
    );
  });
}

console.log('');
console.log(allPass ? 'ALL PAIRS PASS' : 'SOME PAIRS FAILED — adjust tokens and re-run');