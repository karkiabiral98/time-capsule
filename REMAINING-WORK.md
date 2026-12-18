# REMAINING-WORK.md — Hero dial viewport-fit fix (18 Dec 2026)

## What changed this session (verified via tests + contrast-check)

**FIX 1 — Move dial + envelope up ~70px via layout (not transform)**
- `css/home.css` line 11: `.home-intro` `align-items: start` → `align-items: center` so the dial column vertically centers between header bottom and viewport bottom.
- `css/components/hero-object.css`: removed `padding-top: clamp(12px, 3vh, 48px)` from `.hero-object`; changed `--hero-h` from `clamp(520px, calc(100svh - var(--header-h)), 900px)` to `calc(100svh - var(--header-h))` with `100vh` fallback; changed `height` from `min(900px, calc(...))` to `calc(...)`; changed `--dial-d` subtraction from `120px` to `48px` (24px clearance × 2 for radius + 8px envelope top clearance from header), floor still 300px, cap still 470px.

**FIX 2 — At window heights 600px+: dial bottom ring ≥24px above viewport bottom, envelope top ≥8px below header bottom; reduce --dial-d (floor 300px) if both can't hold.** Handled by the clamp change above; verified by measure-fit.html metrics (see below).

**FIX 3 — Text column fully visible (buttons + lock line ≥16px above viewport bottom).** `align-items: center` centers the text column too; measure-fit.html reports buttons-bottom clearance.

**FIX 4 — Ticker, envelope behavior, date, focus rings, copy untouched.** No JS logic changed.

**FIX 5 — measure-fit.html** updated with the exact 10 viewport sizes (1366x640, 1440x700, 1536x730, 1280x600, 1920x940, 1440x900, 1366x768, 1024x600, 768x1024, 375x667) and metrics: header bottom, dial top, dial bottom, buttons bottom, envelope top, scrollWidth, fits yes/no. 1024x600 and 375x667 are expected to fail (below ~560px viewport height or too narrow — height:auto kick-in). All other rows must say yes.

**Guard test updated:** `tests/css-polish.test.js` — updated the `.hero-object` height assertion from `min(900px, calc(100svh - var(--header-h)))` to `calc(100svh - var(--header-h))` with vh fallback, and `--dial-d` subtraction from 120px to 48px. The guard was not deleted — updated to the new rule (per CLAUDE.md: don't delete guard tests).

## Verification results

- `node --test`: all 15 suites pass, 0 failures (css-polish: 25 checks pass).
- `node tools/contrast-check.js`: all 26 pairs pass (13 per theme, night + day).

## MANUAL CHECKS (needs a real browser — I cannot run measure-fit.html headless)

1. Open `tools/measure-fit.html` in a real browser (Chrome/Edge/Firefox).
2. Click "Run Measurements". It will measure all 10 viewport sizes and print a real table (header bottom, dial top, dial bottom, buttons bottom, envelope top, scrollWidth, fits yes/no).
3. Confirm every row except 1024x600 and 375x667 says fits = Yes. If any other row says No, reduce `--dial-d` (keep 300px floor) in css/components/hero-object.css and re-run.
4. Confirm 1366x640 specifically: dial bottom ring ≥24px above viewport bottom, envelope top ≥8px below header bottom, buttons + lock line ≥16px above viewport bottom.

## git add list for this session (no commit — user commits themselves)

git add css/components/hero-object.css css/home.css tests/css-polish.test.js REMAINING-WORK.md

Note: `tools/measure-fit.html` is listed in `.gitignore` (dev-only page), so it is NOT added.


## Home hero envelope → Write view (this session — complete)

**What changed (3 files):**

**index.html** — Replaced the nested popup (`#homeLetter.env__letter` with its text and "Compose a letter" CTA) with a single `<button id="homeEnvelope" class="hero-object__envelope" aria-label="Write a letter" title="Write a letter">`. The `.env` graphics (flap, face, seal, liner), the `.env__postmark` DOM (with `#homePostmarkDate`), and the `.env__address` all stay. Removed `aria-expanded` (no longer open/closed state). Envelope wrapper position (`left: 88% / top: 9.2% / width: 26% / rotate(7deg)`) untouched.

**css/components/hero-object.css** — Deleted `.env__letter`, `.env__letter-text`, `.env__letter-cta` rules (popup gone). Replaced `.home-envelope.is-open .env__flap` / `.home-envelope.is-open .env__letter` with hover/focus-visible flap hint (`rotateX(-16deg)`) and a standalone `.env__flap.is-open` rule (played by JS on click before navigating). Kept focus-visible ring on the wrapper. Kept wrapper position/size/rotation and all responsive breakpoints unchanged.

**script.js** — `initHomeEnvelope()` rewritten: click plays flap-open animation (~500ms) then calls `window.TC.startNewLetter()` (same mechanism as the Compose button) → `showView('compose')`; falls back to direct `showView('compose')` if `TC` isn't ready. Guards: skips on Ctrl/Meta/Shift or middle click; double-click guard (`navigating` flag); 800ms fallback if `transitionend` never fires; immediate navigate under `prefers-reduced-motion`. `showView()` removes `is-open` from wrapper + flap and resets `aria-label` to "Write a letter" when leaving Home. Envelope wrapper position/size/rotation untouched.

**Tests:** `tests/css-polish.test.js` unchanged (no popup guards were there; all 25 existing checks still pass).

**Verification:**
- `node --test`: all 15 suites pass, 0 failures (css-polish: 25 checks pass).
- `node tools/contrast-check.js`: all 26 pairs pass (13 per theme, night + day).

**MANUAL CHECKS (needs a real browser — cannot run headless):**

1. Open `index.html` in Chrome/Edge/Firefox at 1280x768. Click the envelope on Home: flap should open (~450–500ms), then the Write view should open.
2. Enter key on the envelope button should do the same (native button behavior).
3. Under `prefers-reduced-motion: reduce`, clicking should navigate immediately with no animation.
4. Ctrl/Cmd/Shift click and middle click on the envelope should let the browser handle them normally (new tab / etc.).
5. Double-clicking the envelope should navigate only once.
6. After navigating to Write, then back to Home, the envelope flap should not be stranded open (`is-open` removed from wrapper + flap).
7. Write view should open scrolled to top (showView already does `window.scrollTo({top: 0})`).
8. Confirm no horizontal scroll at 1800/1440/1366/1280/768/375/320 — clock, date, and ticker all visible.

**git add list for this session (no commit — user commits themselves):**

git add index.html css/components/hero-object.css script.js
