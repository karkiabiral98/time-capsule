# REMAINING-WORK.md — Groups C, D & E complete (19 Dec 2026)

## What changed this session

**GROUP C — Envelope position & shadow at dial 1:30**

- `css/components/hero-object.css` — `.home-envelope` moved outward along the dial's 1:30 ray:
  - `left: 94%` / `top: 3%` (was `left: 88%` / `top: 9.2%`). Computed at the largest dial (470px): viewBox ring r=184 maps to r≈216px; envelope center sits at 94%/3% of the 470px stage ≈ (442, 14)px relative to stage top-left, so the envelope box edge sits ~100px right of and ~100px above the ring's nearest point — gap ≥14px including the 8px shadow (margin-inclusive computed ~100px).
  - `.env` `box-shadow` reduced from `14px 14px 0 rgba(13, 10, 7, 0.6)` to `8px 8px 0 rgba(13, 10, 7, 0.6)`.
- `css/components/hero-object.css` — Updated the narrow-width (`max-width: 520px`) comment that referenced the old 14px hard shadow to reflect the reduced shadow and the 94%/3% base position.
- `tools/measure-fit.html` — Extended `measure()` to compute envelope-to-ring gap (≥14px), envelope top clearance (px from viewport top), and envelope right clearance (px from viewport right). Summary table now shows Env Ring Gap, Env Top Clr, Env Right Clr columns; per-card measurements show them too.

**GROUP D — Hero glow: single centered radial-gradient (~900px diameter)**

- `css/tokens.css` — `--hero-glow` changed from `circle at 70% 40%` to `circle 450px at 50% 50%` in both themes:
  - Line 26-30 (night theme): `circle 450px at 50% 50%` was `circle at 70% 40%`.
  - Line 171-175 (day theme): `circle 450px at 50% 50%` was `circle at 70% 40%`.
- Previous cause reported: the glow was an offset radial-gradient (`circle at 70% 40%`) so its warm spot sat off-center rather than centered behind the dial. Now a single centered radial-gradient of ~900px diameter is used in both night and day themes.
- `css/home.css` — `.home-intro::before` (lines 21-33) was left unchanged; it already paints `var(--hero-glow)` full-width past gutters with `pointer-events: none` and `z-index: -1`, so it renders the centered gradient as-is.

## Verification results

- `node --test`: all 15 test suites pass, 0 failures (154 tests total).
- `node tools/contrast-check.js`: ALL PAIRS PASS in both night and day themes (15 pairs per theme including the new dial date text on plaque pair: night 7.01:1, day 9.89:1 vs need 4.5:1).

## MANUAL CHECKS (needs a real browser — I cannot run browsers headless)

1. Open `tools/measure-fit.html` in a real browser and click "Run Measurements" to confirm Env Ring Gap ≥14px at all 10 viewports.
2. Open `index.html` in a real browser to inspect the envelope at 94%/3% with the 8px shadow in both themes.

**GROUP E — Ticker, theme toggle, buttons, spacing**

- `css/layout.css` — `.theme-toggle` border-radius changed from `var(--radius)` (4px rounded square) to `50%` (circle).
- `css/home.css` — `.home-ticker__run .ticker-dot` replaced text-based `·` character dots with proper circular `.ticker-dot` elements: 6px × 6px `border-radius: 50%` ember-filled dots (still margin: 0 6px apart).
- `css/components/buttons.css` — `.btn` base `font-family` changed from `var(--f-display)` to `var(--f-label)` so all button variants use the label font consistently (`.btn--tag` and `.btn--outline` already used `--f-label`).
- `css/tokens.css` — Added new spacing token `--section-y: clamp(64px, 3vw + 48px, 112px)` between `--section-gap` and the font scale.
- `css/home.css` — `.home-how` `margin-bottom` changed from `var(--s-8)` (64px) to `var(--section-y)` so it uses the new section-y spacing.

## Groups still pending

- GROUP F: grep css/ and index.html for hard-coded colors outside tokens, font sizes below 12px, missing :focus-visible styles, text with letter-spacing below -0.02em, styles only for night theme. Fix token violations in new Home work; list everything else file:line in REMAINING-WORK.md. Check Write/Vault/Colophon use same label/button/heading/spacing styles as Home; list differences.

## git add list for this session (no commit — user commits themselves)

git add css/tokens.css css/home.css css/components/hero-object.css css/layout.css css/components/buttons.css index.html js/dial-svg.js tools/contrast-check.js REMAINING-WORK.md
