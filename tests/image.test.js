/* ============================================================
   TIME CAPSULE — pure-logic tests (run with Node, no packages)
     node tests/image.test.js
   These cover the photo/EXIF pipeline's testable core:
   long-edge resize math, the 250 KB compressed-size check,
   and file accept/reject. The canvas re-encode that actually
   strips EXIF needs a browser — see MANUAL CHECKS.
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

check('computeResize downscales a wide image to 1200 long edge, keeps ratio', () => {
  const r = img.computeResize(1600, 1200); // 4:3 landscape
  assert.strictEqual(r.width, 1200);
  assert.strictEqual(r.height, 900);
});

check('computeResize downscales a portrait image by its tall edge', () => {
  const r = img.computeResize(800, 1600); // portrait — height is the long edge
  assert.strictEqual(r.width, 600);
  assert.strictEqual(r.height, 1200);
});

check('computeResize keeps small images untouched', () => {
  const r = img.computeResize(500, 400);
  assert.strictEqual(r.width, 500);
  assert.strictEqual(r.height, 400);
});

check('computeResize leaves an image already at the long edge alone', () => {
  const r = img.computeResize(1200, 900);
  assert.strictEqual(r.width, 1200);
  assert.strictEqual(r.height, 900);
});

check('encodedImageBytes decodes a data URL length to ~3 bytes per 4 chars', () => {
  // 'data:image/jpeg;base64,' + 8 base64 chars = 6 bytes
  const url = 'data:image/jpeg;base64,' + 'AAAAAAAA';
  assert.strictEqual(img.encodedImageBytes(url), 6);
});

check('encodedImageBytes ignores padding when counting', () => {
  // 7 data chars + 1 pad char = 6 bytes, not 7
  const url = 'data:image/jpeg;base64,' + 'AAAAAAQ=';
  assert.strictEqual(img.encodedImageBytes(url), 6);
});

check('fitsWithinLimit accepts a photo under 250 KB', () => {
  const url = 'data:image/jpeg;base64,' + 'A'.repeat(300 * 1024); // 225 KB
  const r = img.fitsWithinLimit(url);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.bytes, 225 * 1024);
});

check('fitsWithinLimit rejects a photo over 250 KB with a plain message', () => {
  const url = 'data:image/jpeg;base64,' + 'A'.repeat(334 * 1024); // ~250.5 KB
  const r = img.fitsWithinLimit(url);
  assert.strictEqual(r.ok, false);
  assert.ok(r.reason.length > 0, 'rejection must carry a message');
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
