# REMAINING-WORK.md — Home redesign groups 0/1/2 (18 Dec 2026)

Implementation is complete for the hero dial viewport-fitting fix. Only manual browser checks remain.

## What changed this session (verified via tests + contrast-check)

**GROUP 1/2 — Hero viewport fit (css/components/hero-object.css + tests/css-polish.test.js)**
- `css/components/hero-object.css`: `.hero-object` height = min(900px, calc(100svh - var(--header-h))) with 100vh fallback; padding-top: clamp(12px, 3vh, 48px); `--dial-d = clamp(300px, calc(100svh - var(--header-h) - 120px), 470px)` with 100vh fallback; `.dial-stage width = min(var(--dial-d), calc(100% - 32px))`; `@media (max-height: 560px)` sets height: auto so fit is not forced below ~560px.
- `tests/css-polish.test.js`: 25 checks pass — new guards for --dial-d (svh + vh), home-intro clamp margins/gaps, text-column clamp spacing; updated dial-stage width assertion to min(var(--dial-d), calc(100% - 32px)).
- `.gitignore`: added `tools/measure-fit.html` (dev-only measurement page).
- `tools/measure-fit.html` (new): iframe-based measurement tool testing 10 viewport sizes; loads Time Capsule CSS and reports hero height, dial stage dimensions, overflow, date visibility via postMessage.
- Verified: `node --test` passes all 15 suites / 105 tests (css-polish: 25 checks pass).
- Verified: `node tools/contrast-check.js` passes all 26 pairs (13 per theme, night and day).

## MANUAL CHECKS (needs a real browser — NOT verified)

1. Run `tools/measure-fit.html` with headless Chrome/Edge (or open it in a real browser) at the 10 listed sizes; the key size is 1366x640 (where the clock was previously cut off at the bottom).
2. Confirm the dial fits within the hero at each size, no overflow past the hero bottom, and the date line stays visible.
3. At 1366x640 specifically: confirm the clock text is fully visible (not clipped at the bottom edge).

## git add list for this session (no commit — user commits themselves)

git add .gitignore css/components/hero-object.css tests/css-polish.test.js tools/measure-fit.html REMAINING-WORK.md
