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
function readRoot(rel) { return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'); }

/* Pull out the body of the first `sel { … }` rule that appears in css. */
function block(css, sel) {
  const i = css.indexOf(sel + ' {');
  assert.ok(i !== -1, 'expected a `' + sel + '` rule');
  const start = i + sel.length + 2;
  const end = css.indexOf('\n}', start);
  return css.slice(start, end);
}

/* True when a `sel { … }` rule exists in css. */
function hasRule(css, sel) {
  return css.indexOf(sel + ' {') !== -1;
}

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

console.log('edge alignment (Fix 1)');

check('no plain rule is drawn under the header; the ember scroll line remains', () => {
  const layout = read('layout.css');
  assert.doesNotMatch(layout, /\.site-header::after\s*\{/,
    'the plain rule under the header must be removed entirely (no rule, no line)');
  // The scroll progress line must still exist and still be the ember line.
  assert.match(layout, /\.scroll-progress__fill\s*\{/,
    'the scroll progress fill rule must remain');
  const fill = block(layout, '.scroll-progress__fill');
  assert.match(fill, /background:\s*var\(--ember\)/,
    'the scroll progress fill must stay the ember line');
});

check('footer rule is inset to the footer gutters', () => {
  const layout = read('layout.css');
  const foot = block(layout, '.site-footer');
  assert.doesNotMatch(foot, /border-top/, '.site-footer must not carry a full-width border-top');
  const before = block(layout, '.site-footer::before');
  assert.match(before, /left\s*:\s*var\(--gutter\)/);
  assert.match(before, /right\s*:\s*var\(--gutter\)/);
  assert.match(before, /border-top\s*:\s*1px solid var\(--line\)/);
});

check('specimen card is capped at ~580px and the letter text keeps its measure', () => {
  const home = read('home.css');
  assert.match(block(home, '.home-specimen__frame'), /max-width\s*:\s*580px/,
    '.home-specimen__frame must cap at 580px so the card stays inside the column and band');
  assert.match(block(home, '.home-specimen__body'), /max-width\s*:\s*var\(--measure\)/);
});

console.log('background texture (Fix 2)');

check('background texture is isotropic noise, not stretched streaks', () => {
  const base = read('base.css');
  assert.doesNotMatch(base, /baseFrequency='0\.01 0\.35'/, 'anisotropic streak frequencies must be gone');
  assert.match(base, /baseFrequency='0\.9'/, 'expected the fine isotropic noise frequency');
  assert.match(base, /stitchTiles='stitch'/, 'tile must stay stitchable');
});

console.log('write page type (Fix 3)');

check('placeholders are body text: 14px, no uppercase, no mono', () => {
  const compose = read('components/compose.css');
  for (const sel of ['.paper__hand::placeholder', '.paper__body::placeholder']) {
    const p = block(compose, sel);
    assert.match(p, /font-size\s*:\s*14px/, sel + ' must be 14px');
    assert.doesNotMatch(p, /text-transform/, sel + ' must not be uppercase');
    assert.doesNotMatch(p, /font-family/, sel + ' must use the inherited body font, not a mono label font');
  }
});

check('postmark text is 12px, mixed case, full opacity', () => {
  const postmark = block(read('components/compose.css'), '.postage__postmark');
  assert.match(postmark, /font-size\s*:\s*12px/);
  assert.doesNotMatch(postmark, /text-transform/);
  assert.doesNotMatch(postmark, /opacity/);
  assert.doesNotMatch(postmark, /font-family\s*:\s*var\(--f-label\)/,
    'postmark text must not be the mono label font');
  const counter = block(read('components/compose.css'), '.paper__counter');
  assert.doesNotMatch(counter, /text-transform/);
  const html = readRoot('index.html');
  assert.match(html, />Kathmandu<\/span>/, 'postmark city source must be mixed case');
  assert.doesNotMatch(html, />KATHMANDU<\/span>/, 'postmark city must not be all-caps in the markup');
});

console.log('hero glow (Group A)');

check('hero glow extends past the hero and clears the gutters', () => {
  const home = read('home.css');
  const before = block(home, '.home-intro::before');
  assert.match(before, /top\s*:\s*calc\(-1 \* var\(--s-8\)\)/, 'glow must reach above the hero');
  assert.match(before, /bottom\s*:\s*calc\(-1 \* var\(--s-8\)\)/, 'glow must reach below the hero');
  assert.match(before, /left\s*:\s*calc\(-1 \* var\(--gutter\)\)/, 'glow must clear the left gutter');
  assert.match(before, /right\s*:\s*calc\(-1 \* var\(--gutter\)\)/, 'glow must clear the right gutter');
  assert.doesNotMatch(before, /inset\s*:/, 'a single `inset` shorthand would cap the glow at the hero edges');
  assert.match(before, /background\s*:\s*var\(--hero-glow\)/, 'glow must use the --hero-glow token');
});

check('hero-glow fades to transparent early in both themes (no rectangle)', () => {
  const tokens = read('tokens.css');
  const stops = tokens.match(/--hero-glow: radial-gradient[^;]*;/g) || [];
  assert.ok(stops.length >= 2, 'expected dark and light --hero-glow tokens');
  for (const s of stops) {
    assert.ok(/transparent \d+%/.test(s), 'each --hero-glow must fade to a transparent stop');
    assert.ok(s.indexOf('transparent 60%') === -1, 'the old 60% fade (a visible rectangle) must be gone');
  }
  assert.doesNotMatch(tokens, /transparent 60%/);
});

console.log('write page layout (Fix 4)');

check('the paper is left-aligned with the section head, not centered', () => {
  const compose = block(read('components/compose.css'), '.compose');
  assert.match(compose, /margin\s*:\s*0\s*;/, '.compose must drop the `0 auto` centering');
});

console.log('date field (Fix 5)');

check('a readable long date is shown next to the date input', () => {
  const html = readRoot('index.html');
  assert.match(html, /id="letterDateLong"/, 'expected the #letterDateLong span in index.html');
  const script = readRoot('script.js');
  assert.match(script, /function updateLongDate\(/);
  assert.match(script, /el\.letterDateLong\.textContent/);
});

console.log('theme parity (Group 9)');

check('decorative washes and rings mix tokens, not hard-coded night tints', () => {
  const home = read('home.css');
  const vault = read('components/vault.css');
  const compose = read('components/compose.css');
  // No night-only RGB tints should remain — they would stay fixed in the
  // light theme.
  assert.doesNotMatch(home, /rgba\(224, 85, 43/, 'home.css still hard-codes a night ember tint');
  assert.doesNotMatch(vault, /rgba\(224, 85, 43/, 'vault.css still hard-codes a night ember tint');
  assert.doesNotMatch(vault, /rgba\(201, 162, 90/, 'vault.css still hard-codes a night brass tint');
  assert.doesNotMatch(vault, /rgba\(140, 107, 67/, 'vault.css still hard-codes a night sepia tint');
  assert.doesNotMatch(compose, /rgba\(140, 107, 67/, 'compose.css still hard-codes a night sepia tint');
  // The replacements must mix a semantic token so both themes follow.
  assert.match(home, /color-mix\(in srgb, var\(--ember\) 12%, transparent\)/, 'the intro dot ring must mix the ember token');
  assert.match(vault, /color-mix\(in srgb, var\(--brass\) 10%, transparent\)/, 'the waiting/sent badge wash must mix the brass token');
  assert.match(vault, /color-mix\(in srgb, var\(--sepia\) 14%, transparent\)/, 'the ready badge wash must mix the sepia token');
  assert.match(vault, /color-mix\(in srgb, var\(--ember\) 25%, transparent\)/, 'the timeline "today" ring must mix the ember token');
  assert.match(compose, /color-mix\(in srgb, var\(--sepia\) 10%, transparent\)/, 'the seal-link wash must mix the sepia token');
});

console.log('meta + titles (Fix 6)');

check('every view has a unique document title, and the page has a meta description', () => {
  const html = readRoot('index.html');
  assert.match(html, /<meta name="description"/, 'expected a <meta name="description"> in index.html');
  const script = readRoot('script.js');
  const m = script.match(/const VIEW_TITLES = \{([\s\S]*?)\n  \};/);
  assert.ok(m, 'expected a `VIEW_TITLES` map in script.js');
  const titles = m[1].match(/'[^']+'/g);
  assert.ok(titles && titles.length >= 5, 'expected one title per view in script.js');
  assert.strictEqual(new Set(titles).size, titles.length, 'view titles must be unique');
});

console.log('ticker spacing (this session — ticker keeps moving, gap kept)');

check('ticker track animates ticker-scroll linear infinite', () => {
  const home = read('home.css');
  const track = block(home, '.home-ticker__track');
  assert.match(track, /animation:\s*ticker-scroll\s+60s\s+linear\s+infinite/,
    '.home-ticker__track must keep `animation: ticker-scroll 60s linear infinite`');
  assert.match(track, /will-change:\s*transform/, '.home-ticker__track must keep `will-change: transform`');
});

check('keyboard focus inside the strip pauses the ticker', () => {
  const home = read('home.css');
  assert.match(home, /\.home-ticker:focus-within\s*\.home-ticker__track\s*\{/,
    'expected a `.home-ticker:focus-within .home-ticker__track` rule');
  assert.match(home, /animation-play-state:\s*paused/,
    'the focus-within rule must set `animation-play-state: paused`');
});

check('@keyframes ticker-scroll runs translateX(0) → translateX(-50%)', () => {
  const home = read('home.css');
  assert.match(home, /@keyframes\s+ticker-scroll\s*\{/,
    'expected a `@keyframes ticker-scroll` block');
  assert.match(home, /from\s*\{\s*transform\s*:\s*translateX\(0\)/,
    'keyframes must start at `translateX(0)`');
  assert.match(home, /to\s*\{\s*transform\s*:\s*translateX\(-50%\)/,
    'keyframes must end at `translateX(-50%)`');
});

check('ticker→"How it works" gap is kept on the steps section', () => {
  const home = read('home.css');
  const below = block(home, '.home-below');
  assert.match(below, /padding-top:\s*var\(--s-9\)/,
    '.home-below must keep `padding-top: var(--s-9)` (~96px) so the ticker bottom is ~88px from "How it works"');
});

console.log('hero viewport-height sizing (this session — fits on common laptop viewport)');

check('hero-object uses viewport-height sizing with svh/vh fallback', () => {
  const heroObj = read('components/hero-object.css');
  const heroObjBlock = block(heroObj, '.hero-object');
  // Must have height using min(880px, calc(100svh - var(--header-h))) with vh fallback
  assert.match(heroObjBlock, /height:\s*min\(880px,\s*calc\(100svh\s*-\s*var\(--header-h\)\)\)/,
    '.hero-object must use `height: min(880px, calc(100svh - var(--header-h)))`');
  assert.match(heroObjBlock, /height:\s*min\(880px,\s*calc\(100vh\s*-\s*var\(--header-h\)\)\)/,
    '.hero-object must have vh fallback: `height: min(880px, calc(100vh - var(--header-h)))`');
});

check('dial-stage diameter follows available height with 300px floor and 470px cap', () => {
  const heroObj = read('components/hero-object.css');
  const stageBlock = block(heroObj, '.dial-stage');
  // Must use min(var(--dial-d), calc(100% - 32px)) to follow available height
  assert.match(stageBlock, /width:\s*min\(var\(--dial-d\),\s*calc\(100%\s*-\s*32px\)\)/,
    '.dial-stage must use `width: min(var(--dial-d), calc(100% - 32px))` for height-aware diameter');
});

check('--dial-d uses viewport height with 300px floor, 470px cap, svh/vh fallback', () => {
  const heroObj = read('components/hero-object.css');
  const heroObjBlock = block(heroObj, '.hero-object');
  // Must have --dial-d: clamp(300px, calc(100svh - var(--header-h) - 48px), 470px) with vh fallback
  assert.match(heroObjBlock, /--dial-d:\s*clamp\(300px,\s*calc\(100svh\s*-\s*var\(--header-h\)\s*-\s*48px\)\s*,\s*470px\)/,
    '.hero-object must define `--dial-d: clamp(300px, calc(100svh - var(--header-h) - 48px), 470px)`');
  assert.match(heroObjBlock, /--dial-d:\s*clamp\(300px,\s*calc\(100vh\s*-\s*var\(--header-h\)\s*-\s*48px\)\s*,\s*470px\)/,
    '.hero-object must have vh fallback for --dial-d: `clamp(300px, calc(100vh - var(--header-h) - 48px), 470px)`');
});

check('home-intro margins and gaps scale with viewport height using clamp()', () => {
  const home = read('home.css');
  const introBlock = block(home, '.home-intro');
  // margin-top should use clamp with vh
  assert.match(introBlock, /margin-top:\s*clamp\([^)]*vh[^)]*\)/,
    '.home-intro margin-top must use clamp() with vh unit');
  // margin-bottom should use clamp with vh
  assert.match(introBlock, /margin-bottom:\s*clamp\([^)]*vh[^)]*\)/,
    '.home-intro margin-bottom must use clamp() with vh unit');
  // gap should use clamp with vh
  assert.match(introBlock, /gap:\s*clamp\([^)]*vh[^)]*\)/,
    '.home-intro gap must use clamp() with vh unit');
});

check('text column internal spacing scales with viewport height', () => {
  const home = read('home.css');
  // Check eyebrow margin-bottom
  const eyebrow = block(home, '.home-intro__eyebrow');
  assert.match(eyebrow, /margin-bottom:\s*clamp\([^)]*vh[^)]*\)/,
    '.home-intro__eyebrow margin-bottom must use clamp() with vh');
  // Check title margin-bottom
  const title = block(home, '.home-intro__title');
  assert.match(title, /margin-bottom:\s*clamp\([^)]*vh[^)]*\)/,
    '.home-intro__title margin-bottom must use clamp() with vh');
  // Check lede margin-bottom
  const lede = block(home, '.home-intro__lede');
  assert.match(lede, /margin-bottom:\s*clamp\([^)]*vh[^)]*\)/,
    '.home-intro__lede margin-bottom must use clamp() with vh');
  // Check actions margin-bottom
  const actions = block(home, '.home-intro__actions');
  assert.match(actions, /margin-bottom:\s*clamp\([^)]*vh[^)]*\)/,
    '.home-intro__actions margin-bottom must use clamp() with vh');
});

check('--header-h token defined in tokens.css', () => {
  const tokens = read('tokens.css');
  assert.match(tokens, /--header-h:\s*72px/,
    'tokens.css must define --header-h: 72px for viewport-height calculations');
});

console.log('vault + arrival polish (this session)');

check('sealed card shows a plain-text note, not a disabled button; actions wrap', () => {
  const vault = read('components/vault.css');
  const actions = block(vault, '.capsule__actions');
  assert.match(actions, /flex-wrap\s*:\s*wrap/,
    '.capsule__actions must wrap so its buttons never overflow the card');
  const btn = block(vault, '.capsule__btn');
  assert.match(btn, /flex\s*:\s*1 1 auto/, '.capsule__btn must be `flex: 1 1 auto` so buttons share a row evenly');
  assert.match(btn, /min-width\s*:\s*0/, '.capsule__btn must allow shrinking (min-width: 0)');
  assert.match(btn, /min-height\s*:\s*40px/, '.capsule__btn must keep a uniform min-height');
  const sealed = block(vault, '.capsule__sealed');
  assert.match(sealed, /color\s*:\s*var\(--text-soft\)/, 'the sealed note must use the readable --text-soft token');
  assert.match(sealed, /font-style\s*:\s*italic/, 'the sealed note is a calm italic text line, not a button');
  const script = readRoot('script.js');
  assert.doesNotMatch(script, /<button[^>]*disabled>Sealed/,
    'the disabled "Sealed — cannot be edited" button must be gone from the card markup');
  assert.match(script, /<p class="capsule__sealed">Sealed — cannot be edited<\/p>/,
    'the sealed note must be a <p class="capsule__sealed"> with the same wording for screen readers');
});

check('vault backup warning is --text-soft with a small ember rule, not dark red on near-black', () => {
  const vault = read('components/vault.css');
  const warning = block(vault, '.vault-backup__warning');
  assert.match(warning, /color\s*:\s*var\(--text-soft\)/,
    '.vault-backup__warning must use --text-soft (passes 4.5:1 in both themes)');
  assert.doesNotMatch(warning, /accent-deep/, 'the old dark-red --accent-deep color must be gone');
  assert.match(warning, /border-left\s*:\s*2px solid var\(--ember\)/,
    'the warning keeps a small left ember rule');
});

check('arrival buttons read as one set: all three uppercase mono, even 262px measure', () => {
  const open = read('components/open.css');
  const m = open.match(/#arrivalLetter \.letter-reveal__foot \.btn \{\n([\s\S]*?)\n\}/);
  assert.ok(m, 'expected a base `#arrivalLetter .letter-reveal__foot .btn` rule (outside the media block)');
  const body = m[1];
  assert.match(body, /min-width\s*:\s*262px/, 'all three arrival buttons must keep the 262px measure');
  assert.match(body, /text-transform\s*:\s*uppercase/, 'tag buttons must be brought up to the wax button\'s uppercase style');
  assert.match(body, /font-size\s*:\s*15px/);
  assert.match(body, /letter-spacing\s*:\s*0\.08em/);
});

check('arrival heading shares the 760px column of the letter card', () => {
  const open = read('components/open.css');
  const head = block(open, '#view-arrival .arrival .section-head');
  assert.match(head, /max-width\s*:\s*760px/, 'the arrival heading must sit in the same 760px column as the card');
  assert.match(head, /margin\s*:\s*0 auto 22px/, 'the heading must be centred on that column');
});

check('contrast-check.js carries the vault-backup warning pair', () => {
  const tool = readRoot('tools/contrast-check.js');
  assert.match(tool, /vault backup warning \(text-soft on bg\)/,
    'expected the named pair `vault backup warning (text-soft on bg)` in tools/contrast-check.js');
});

console.log('  css-polish: ' + passed + ' checks passed');
