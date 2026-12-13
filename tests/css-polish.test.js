/* ============================================================
   TIME CAPSULE — CSS polish guards (run with Node, no packages)
     node tests/css-polish.test.js
   CSS has no test runner of its own, so these read the source
   files directly and assert the two Bug #8 polish fixes are in
   place: font-synthesis off (no faux-bold synthesis) and a
   55–70 char measure on the hero paragraph.
   ============================================================ */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

const cssDir = path.join(__dirname, '..', 'css');
function read(rel) { return fs.readFileSync(path.join(cssDir, rel), 'utf8'); }

console.log('css polish (Bug #8)');

check('font-synthesis is disabled in base.css (no faux-bold synthesis)', () => {
  const base = read('base.css');
  assert.match(base, /font-synthesis\s*:\s*none/, 'expected `font-synthesis: none` in css/base.css');
});

check('hero lede uses a 55–70 char measure, not a fixed px width', () => {
  const home = read('home.css');
  // The lede must set a ch-based measure; assert the token or a ch value is used.
  const m = home.match(/\.home-intro__lede\s*\{([\s\S]*?)\n\}/);
  assert.ok(m, 'expected a `.home-intro__lede` rule in css/home.css');
  const body = m[1];
  const ch = body.match(/max-width\s*:\s*(var\(--measure\)|(\d+)ch)/);
  assert.ok(ch, 'expected `.home-intro__lede` to carry a ch-based max-width');
  if (ch[2] && !/var\(--measure\)/.test(ch[0])) {
    const n = parseInt(ch[2], 10);
    assert.ok(n >= 55 && n <= 70, 'hero lede measure ' + n + 'ch is outside the 55–70 target');
  }
});

check('first-line indent mechanism is removed from the hero lede', () => {
  const home = read('home.css');
  assert.doesNotMatch(home, /\.home-intro__lede::first-line/,
    'expected the `.home-intro__lede::first-line` rule to be removed');
  assert.doesNotMatch(home, /text-indent\s*:\s*2\.5em/,
    'expected the `text-indent: 2.5em` first-line mechanism to be removed');
});

console.log('  css-polish: ' + passed + ' checks passed');
