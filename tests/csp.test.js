/* ============================================================
   TIME CAPSULE — CSP / subpath readiness tests (plain script)
     node tests/csp.test.js
   ============================================================ */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok  ' + name);
}

console.log('csp');

const html = read('index.html');

// (a) No inline event handlers (on...= attributes) anywhere in index.html.
check('index.html has no on...= attributes', () => {
  const tags = html.match(/<[^>]+>/g) || [];
  const offenders = tags.filter(t => /\son[a-z]+\s*=/.test(t));
  assert.strictEqual(offenders.length, 0, 'inline handler found: ' + offenders.join(' '));
});

// Shared helpers: pull the CSP meta and the configured Supabase host.
function cspContent() {
  const m = html.match(/<meta\s[^>]*http-equiv=["\']Content-Security-Policy["\'][^>]*>/i);
  assert.ok(m, 'CSP meta tag not found in index.html');
  const tag = m[0];
  // The meta tag uses double quotes; the CSP value may contain single quotes.
  const c = tag.match(/content=["']([^"]*)["']/);
  assert.ok(c, 'content attribute not found on CSP meta');
  return c[1];
}

function supabaseUrl() {
  const cfg = read('js/config.js');
  const m = cfg.match(/SUPABASE_URL:\s*["']([^"']+)["']/);
  assert.ok(m, 'SUPABASE_URL not found in js/config.js');
  return m[1];
}

// (b) connect-src must allow the exact host parsed from js/config.js.
check('CSP connect-src contains the config.js Supabase host', () => {
  const host = new URL(supabaseUrl()).host;
  const csp = cspContent();
  assert.ok(csp.includes('https://' + host), 'connect-src missing https://' + host);
});

// (c) SUPABASE_URL is base-only: https, bare host, no path, no trailing slash, *.supabase.co
check('config.js SUPABASE_URL is base-only', () => {
  const u = new URL(supabaseUrl());
  assert.strictEqual(u.protocol, 'https:', 'must be https');
  assert.strictEqual(u.pathname.replace(/\/+$/, ''), '', 'must have no path');
  assert.ok(!supabaseUrl().endsWith('/'), 'must have no trailing slash');
  assert.ok(u.host.endsWith('.supabase.co'), 'host must end with .supabase.co');
});

// Subpath readiness: no root-absolute references in the shipped files.
function filesIn(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) out.push(...filesIn(p));
    else out.push(path.relative(root, p));
  }
  return out;
}

check('no root-absolute href/src/url() in index.html, js/, lib/, css/', () => {
  const files = ['index.html', 'script.js']
    .concat(filesIn(path.join(root, 'js')))
    .concat(filesIn(path.join(root, 'lib')))
    .concat(filesIn(path.join(root, 'css')));
  const bad = [];
  for (const rel of files) {
    const src = read(rel);
    const m = src.match(/(?:href|src)\s*=\s*["']\/[^"']*/g);
    if (m) bad.push(rel + ': ' + m.join(' '));
  }
  assert.strictEqual(bad.length, 0, 'root-absolute path found: ' + bad.join(' | '));
});

console.log('passed ' + passed + ' test' + (passed === 1 ? '' : 's'));
