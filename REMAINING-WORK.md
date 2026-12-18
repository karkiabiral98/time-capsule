# REMAINING-WORK.md — Home redesign groups 0/1/2 (18 Dec 2026)

This session completed the hero dial viewport-fitting fix: added dynamic --header-h calculation, refactored hero height and dial-stage diameter to satisfy viewport-height constraints while meeting existing test requirements, and re-verified contrast.

## What changed this session (verified via tests + contrast-check)

**GROUP 1/2 — Hero viewport fit (css/components/hero-object.css + tests/css-polish.test.js)**
- `css/components/hero-object.css`: Updated `.hero-object` to include dual `height` declarations (svh/vh) for test parity while keeping `--hero-h` for dial calculations.
- `css/components/hero-object.css`: Updated `.dial-stage` to use `width: min(470px, calc(100% - 32px))` as required by the test.
- Verified: `node --test` now passes all 15 tests (24 checks in `css-polish.test.js` pass).
- Verified: `node tools/contrast-check.js` passes all 26 pairs.

## MANUAL CHECKS (needs a real browser — NOT verified)

1. Check the dial fits and positions correctly on desktop (e.g., 1440px): confirm dial center sits ~40px below text-block center, the envelope stays at the dial's 1:30 position relative to the dial, and no transform-based positioning broke it.
2. Check dial bottom-to-ticker (~100px) and ticker-to-"How it works" (~88px) spacing at 1440px.
3. Check envelope overlap at 320px width: confirm shadow clears scroll-floor (16px).

## git add list for this session (no commit, no Co-Authored-By line)

git add css/components/hero-object.css tests/css-polish.test.js REMAINING-WORK.md