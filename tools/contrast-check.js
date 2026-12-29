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
    bg:        '#150F0C',
    surface:   '#1C1410',
    'surface-2': '#261B14',
    text:      '#F1E6D0',
    'text-soft': '#B89B6E',
    'text-soft-2': '#8C7352',
    line:      '#8C7352',
    sheet:     '#F2E8D2',
    'sheet-ink':    '#1C1410',
    'sheet-ink-soft': '#6B5A45',
    brass:     '#C9A25A',
    ember:     '#E4512B',
    accent:    '#E4512B',   // = --ember
    'accent-deep': '#B43D1C',
    'on-accent': '#150F0C', // = --bg-primary
    'pill-active': '#F1E6D0',
    'pill-ink':    '#1C1410',
    // Phase-3 home restyle: fixed warm decorative values set on #view-home
    // in css/home.css (same in both themes — judged, not token-derived).
    'home-tape':   '#decba4',
    'home-tint':   '#f0c9af',
    // Vault count sits on a 20%-ember radial glow; this is that glow
    // composited over the night page background.
    'vault-glow':  '#3E1C12',
    // Date chip: dark translucent on night (rgba composited over bg at check time).
    'dial-plaque': 'rgba(28, 20, 16, 0.55)'
  },
  day: {
    bg:        '#E8DCC0',
    surface:   '#F2E8D2',
    'surface-2': '#D9C9A8',
    text:      '#1C1712',
    'text-soft': '#4A3520',
    'text-soft-2': '#8C7352',
    line:      '#6B5A45',
    sheet:     '#FAF4E4',
    'sheet-ink':    '#1C1712',
    'sheet-ink-soft': '#3D342A',
    brass:     '#7A5A20',
    ember:     '#9A3812',
    accent:    '#9A3812',   // = --ember
    'accent-deep': '#7A2C10',
    'on-accent': '#FAF4E4', // = --sheet
    'pill-active': '#F1E6D0',
    'pill-ink':    '#1C1410',
    // Phase-3 home restyle: fixed warm decorative values set on #view-home
    // in css/home.css (same in both themes — judged, not token-derived).
    'home-tape':   '#decba4',
    'home-tint':   '#f0c9af',
    // Vault count sits on a 20%-ember radial glow; this is that glow
    // composited over the day page background.
    'vault-glow':  '#d8bb9d',
    // Date chip: light translucent on day (rgba composited over bg at check time).
    'dial-plaque': 'rgba(250, 244, 228, 0.72)'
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
    { name: 'text-soft on surface-2 (ticker)', fg: t['text-soft'], bg: t['surface-2'], need: bodyNeed, level: 'body' },
    { name: 'footer text on bg',        fg: t['text-soft'],   bg: t.bg,        need: bodyNeed, level: 'body' },
    { name: 'vault backup warning (text-soft on bg)', fg: t['text-soft'], bg: t.bg, need: bodyNeed, level: 'body' },
    { name: 'pill-ink on pill-active (nav)', fg: t['pill-ink'], bg: t['pill-active'], need: 3.0, level: 'large' },
    { name: 'ember on bg (links)',      fg: t.ember,          bg: t.bg,        need: 4.5, level: 'body' },
    { name: 'ember on bg (large/UI)',    fg: t.ember,          bg: t.bg,        need: 3.0, level: 'large' },
    { name: 'on-accent on accent',       fg: t['on-accent'],   bg: t.accent,    need: 4.5, level: 'body' },
    { name: 'sheet-ink-soft on sheet',  fg: t['sheet-ink-soft'], bg: t.sheet, need: 3.0, level: 'large' },
    { name: 'sheet-ink-soft on sheet (body)', fg: t['sheet-ink-soft'], bg: t.sheet, need: 4.5, level: 'body' },
    { name: 'line vs bg (non-text)',     fg: t.line,           bg: t.bg,        need: 3.0, level: 'large' },
    // Paper-surface pairs (ink-on-paper fixes in base/open/compose/buttons):
    // body text and outlined tag buttons on the cream sheet, the accent
    // border a tag button takes on hover, and the sheet card's border.
    { name: 'sheet-ink on sheet',         fg: t['sheet-ink'],    bg: t.sheet,   need: bodyNeed, level: 'body' },
    { name: 'sheet-ink on sheet (UI)',    fg: t['sheet-ink'],    bg: t.sheet,   need: 3.0, level: 'large' },
    { name: 'accent on sheet (hover)',    fg: t.accent,          bg: t.sheet,   need: 3.0, level: 'large' },
    { name: 'accent-deep on sheet',       fg: t['accent-deep'],  bg: t.sheet,   need: bodyNeed, level: 'body' },
    { name: 'line vs sheet (border)',     fg: t.line,            bg: t.sheet,   need: 3.0, level: 'large' },
    // The dial face is transparent over the page background, so the
    // date text (var(--text-soft)) is checked against t.bg.
    { name: 'dial date text on dial background', fg: t['text-soft'], bg: t.bg, need: 4.5, level: 'body' },
    // Date text sits on the --dial-plaque chip (dark translucent on night,
    // light translucent on day). Plaque bg = resolved over t.bg.
    { name: 'dial date text on plaque',        fg: t['text-soft'], bg: t['dial-plaque'], need: 4.5, level: 'body' },
    // Delivery date field: placeholder text and the calendar icon button
    // use --sheet-ink-soft on the cream sheet.
    { name: 'date-field placeholder on sheet',  fg: t['sheet-ink-soft'], bg: t.sheet, need: 4.5, level: 'body' },
    { name: 'date-field calendar icon on sheet',fg: t['sheet-ink-soft'], bg: t.sheet, need: 3.0, level: 'large' },
   // Ruled paper textarea: ink on paper with ruling
   { name: 'sheet-ink on sheet with ruling',   fg: t['sheet-ink'], bg: t.sheet, need: 4.5, level: 'body' },
   // Ruled paper textarea: placeholder italic on paper
   { name: 'sheet-ink-soft italic on sheet',  fg: t['sheet-ink-soft'], bg: t.sheet, need: 4.5, level: 'body' },
   // Ruled paper textarea: focus indicator on paper
   { name: 'accent focus on sheet',           fg: t.accent, bg: t.sheet, need: 3.0, level: 'large' },
   // --- Phase 4: home restyle (Phase 3) new pairs, both themes ---
   // Step cards + compose-preview card: raised surface = --home-surface (= --surface-2)
   { name: 'text on surface-2 (step title, preview)', fg: t.text,        bg: t['surface-2'], need: bodyNeed, level: 'body' },
   { name: 'text-soft on surface-2 (step body, example, chip label)', fg: t['text-soft'], bg: t['surface-2'], need: bodyNeed, level: 'body' },
   // Ember step icons on the raised card surface (large/UI, non-text 3.0)
   { name: 'ember on surface-2 (step icon)',  fg: t.ember,       bg: t['surface-2'], need: 3.0, level: 'large' },
   // Vault teaser: the 96px count is ember over its 20%-ember radial glow
   // (vault-glow = glow colour composited over the page background).
   { name: 'ember on vault glow (vault count)', fg: t.ember, bg: t['vault-glow'], need: 3.0, level: 'large' },
   // Vault "Open the vault" outline button border (non-text 3.0)
   { name: 'brass on bg (vault button border)', fg: t.brass,  bg: t.bg,  need: 3.0, level: 'large' },
   // Specimen letter card: the card's paper face vs its 1px --line border
   // is the edge that identifies the card against the raised band (1.4.11).
   { name: 'line on surface-2 (specimen card edge)', fg: t.line, bg: t['surface-2'], need: 3.0, level: 'large' },
   { name: 'sheet-ink on home-tint (highlight)',  fg: t['sheet-ink'], bg: t['home-tint'], need: 4.5, level: 'body' },
   // Decorative tape strip: pure decoration, no WCAG contrast requirement.
   { name: 'home-tape on sheet (decorative)',   fg: t['home-tape'], bg: t.sheet,       need: 1.0, level: 'deco' }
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

// Resolve an rgba() color over a hex background (alpha compositing).
function resolveRgba(rgba, bgHex) {
  var m = rgba.match(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)/);
  if (!m) return hexToRgb(rgba);
  var r = +m[1], g = +m[2], b = +m[3], a = +m[4];
  var bg = hexToRgb(bgHex);
  return [
    Math.round(a * r + (1 - a) * bg[0]),
    Math.round(a * g + (1 - a) * bg[1]),
    Math.round(a * b + (1 - a) * bg[2])
  ];
}

function hexOrRgbToRgb(c, bgHex) {
  if (c.charAt(0) === '#') return hexToRgb(c);
  if (c.charAt(0) === 'r') return resolveRgba(c, bgHex);
  return hexToRgb(c);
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
  pairs(t, name).forEach(function (p) {
    // Resolve rgba fills over the theme's page background so the contrast
    // math sees the actual composed colour.
    var fgRgb = hexOrRgbToRgb(p.fg, t.bg);
    var bgRgb = hexOrRgbToRgb(p.bg, t.bg);
    var fgHex = '#' + fgRgb.map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
    var bgHex = '#' + bgRgb.map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
    var ratio = contrastRatio(fgHex, bgHex);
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