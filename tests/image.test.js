/* ============================================================
   TIME CAPSULE — pure-logic tests (run with Node, no packages)
     node tests/image.test.js
   These cover the photo/EXIF pipeline's testable core:
   resize math and file accept/reject. The canvas re-encode
   that actually strips EXIF needs a browser — see MANUAL CHECKS.
   ============================================================ */
'use strict';
const assert = require('assert');
const img = require('../lib/image.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('image helpers');

check('computeResize downscales a wide image to 640, keeps ratio', () => {
  const r = img.computeResize(1280, 960); // 4:3
  assert.strictEqual(r.width, 640);
  assert.strictEqual(r.height, 480);
});

check('computeResize keeps small images untouched', () => {
  const r = img.computeResize(500, 400);
  assert.strictEqual(r.width, 500);
  assert.strictEqual(r.height, 400);
});

check('computeResize handles exact-boundary width', () => {
  const r = img.computeResize(640, 800);
  assert.strictEqual(r.width, 640);
  assert.strictEqual(r.height, 800);
});

check('acceptedImage rejects non-images', () => {
  const r = img.acceptedImage('text/plain', 1000);
  assert.strictEqual(r.ok, false);
});

check('acceptedImage rejects an oversized image (>8MB)', () => {
  const r = img.acceptedImage('image/jpeg', 9 * 1024 * 1024);
  assert.strictEqual(r.ok, false);
});

check('acceptedImage accepts a valid small image', () => {
  const r = img.acceptedImage('image/png', 200000);
  assert.strictEqual(r.ok, true);
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
