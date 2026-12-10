/* ============================================================
   TIME CAPSULE — theme helpers (run with Node, no packages)
     node --test tests/theme.test.js
   Covers the pure logic in js/theme.js: normalising an
   arbitrary value, resolving a saved choice against the
   system setting, and stepping between the two themes.
   The DOM wiring (button, persistence) needs a browser —
   see MANUAL CHECKS.
   ============================================================ */
'use strict';
const assert = require('assert');
const theme = require('../js/theme.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('theme helpers');

check('normalizeTheme accepts "dark"', () => {
  assert.strictEqual(theme.normalizeTheme('dark'), 'dark');
});

check('normalizeTheme accepts "light"', () => {
  assert.strictEqual(theme.normalizeTheme('light'), 'light');
});

check('normalizeTheme rejects junk values', () => {
  assert.strictEqual(theme.normalizeTheme('solar'), null);
  assert.strictEqual(theme.normalizeTheme(''), null);
  assert.strictEqual(theme.normalizeTheme(null), null);
  assert.strictEqual(theme.normalizeTheme(42), null);
});

check('resolve honours a saved choice', () => {
  assert.strictEqual(theme.resolve('light', false), 'light');
  assert.strictEqual(theme.resolve('dark', true), 'dark');
});

check('resolve falls back to the system when nothing is saved', () => {
  assert.strictEqual(theme.resolve(null, true), 'light');
  assert.strictEqual(theme.resolve(null, false), 'dark');
  // Junk stored value is the same as no stored value.
  assert.strictEqual(theme.resolve('oops', true), 'light');
});

check('resolve defaults to dark when the system has no preference', () => {
  // systemLight false = "no light preference" -> dark.
  assert.strictEqual(theme.resolve(null, false), 'dark');
});

check('nextTheme flips light -> dark', () => {
  assert.strictEqual(theme.nextTheme('light'), 'dark');
});

check('nextTheme flips dark -> light', () => {
  assert.strictEqual(theme.nextTheme('dark'), 'light');
});

check('nextTheme treats any unknown current value as dark -> light', () => {
  assert.strictEqual(theme.nextTheme('nonsense'), 'light');
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
