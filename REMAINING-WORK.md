# REMAINING-WORK.md — Time Capsule home redesign groups (18 Dec 2026)

This session changed Group A (hero glow), B (envelope), C (specimen) and E (actions
wrapping). Group D was SKIPPED — the pasted console output was empty, so there was no
evidence of a problem with the hero label or the clock hands. No commits, no new
packages. I cannot see the page: everything below that needs a browser is a MANUAL
CHECK, not something I verified.

## Files changed this session
- `css/home.css` — `.home-intro::before` (glow), `.home-specimen` hairlines, `.home-intro__actions` wrap + `min-width:900px` nowrap rule.
- `css/tokens.css` — dark + light `--hero-glow` fade to transparent early.
- `css/components/hero-object.css` — closed-envelope redraw (liner/postmark hidden, hard shadow, diagonal folds, round ember seal).
- `tests/css-polish.test.js` — new "hero glow (Group A)" guard (2 checks).
- `PROGRESS.md` — 3-line entry appended.
- `.tmp-test/` deleted (its group-a test was promoted into `tests/css-polish.test.js`).

## Headless checks I ran (real output, not a browser)
- `node --test` → 14 test files, pass 14, fail 0, exit 0.
- `node tests/css-polish.test.js` → "css-polish: 14 checks passed" (includes the new Group A guard, which fails on the old CSS).
- `node tools/contrast-check.js` → "ALL PAIRS PASS" (night + day).

## MANUAL CHECKS (I need you to open the page in a browser)
1. **Group A — hero glow:** the glow behind the dial should have no visible rectangle edge,
   fading to transparent well before any edge, in both night and day themes, at 320/768/1280/1366/1920.
2. **Group B — envelope:** a closed grey-beige envelope — V flap, two lower diagonal fold lines
   meeting at the flap tip, a round ember wax seal with a small highlight at the tip, a hard dark
   offset shadow (+14/+14). The mountain triangle and the postmark ring should be GONE; no stray
   dots near the lower-left or right edge; no thin 1px edge ring.
3. **Group C — specimen:** the card should sit at ~-2deg tilt (if it still looks flat, hard-reload
   to rule out a cached stylesheet — the rotation is present in `css/home.css` with no override);
   a thin rule under the "Written / Opened" lines; the italic ember "— Me, five years ago"
   signature visible; the whole section full-bleed with a slightly lighter tone and a hairline
   above and below.
4. **Group E — actions:** at 320 and 375 the "Compose a letter" button and "Visit the vault"
   link may wrap onto two lines with no horizontal scroll; at ≥900px they stay on one line.
5. **Group D — hero label + clock hands:** NOT checked this session (console output was empty).
   If the "Slow mail, sealed in your browser" label or the hands look wrong, tell me what you see
   and I'll investigate (hidden / zero-height / clipped under the sticky header / opacity /
   reduced-motion / z-order). Hands must sit OVER the envelope and pivot at the dial centre.

## Open items carried over (still unresolved)
- `js/postmark-date.test.js` — broken duplicate of `tests/postmark-date.test.js` (missing
  `assert` import); flagged for `git rm` but not deleted without your sign-off.
- `--text-soft-2` token in `css/tokens.css` is unused; can be removed if you want.

## git add (no commit — you commit yourself)
git add css/home.css css/tokens.css css/components/hero-object.css tests/css-polish.test.js PROGRESS.md REMAINING-WORK.md
