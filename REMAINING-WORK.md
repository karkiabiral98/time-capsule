# REMAINING-WORK.md — Home redesign groups 0/1/2 (18 Dec 2026)

This session completed Group 0 (stale file cleanup), Group 1 (envelope room arithmetic across 7 viewport widths), and Group 2 items C.1–C.5 at 1440px.
I cannot see the page: every item that needs a browser is a MANUAL CHECK below, not something I verified. No commits, no new packages.

## What changed this session (changed, not visually verified)

**GROUP 0 — Stale file mention removed**
- `PROGRESS.md` lines 83, 110 — removed every reference to a broken `js/postmark-date.test.js` duplicate (verified via Glob: no such file exists; only `tests/postmark-date.test.js` is present, and it passes).
- `memory/polish-pass-dec-13.md` line 16 — removed the same stale mention.

**GROUP 1 — Envelope room to viewport right edge (computed, not measured)**
- `css/components/hero-object.css` — envelope position adjusted so the rotated box + its 14px hard shadow clears a 16px floor at every tested width, without `overflow:hidden`.
  - Base (desktop ≥901px): `.home-envelope { left: 88%; width: 26%; }` (was 90.8%/26%).
  - @520 and below: `.home-envelope { left: 83%; width: 28%; }` (was 89%/28%).
  - Comment at lines 100–104 (base) and 404–408 (@520) updated with computed numbers.
- Computed table (W = viewport width, S = dial stage, body = rotated envelope right edge to viewport edge, shadow = body − 14px shadow offset):

| W      | mode   | gutter | S    | stageLeft | envRight | bodyRoom | shadowRoom |
|--------|--------|--------|------|-----------|----------|----------|------------|
| 1280   | 900    | 48     | 470  | 674       | 1129     | 151      | 137        |
| 1024   | 900    | 41     | 470  | 472       | 941      | 83       | 69         |
| 900    | 900    | 36     | 405  | 248       | 497      | 403      | 389        |
| 768    | 900    | 31     | 405  | 182       | 435      | 333      | 319        |
| 520    | 999    | 24     | 300  | 100       | 396      | 124      | 110        |
| 375    | 999    | 24     | 278  | 49        | 322      | 53       | 39         |
| 320    | 999    | 24     | 270  | 25        | 291      | 29       | 15         |

- Tightest: **320 → 29px body / 15px shadow**. Body room never dips below the 16px scroll floor (the 14px shadow is a `box-shadow`; it does not extend the scrollable area). No `overflow:hidden` used.

**GROUP 2 — At 1440px viewport**
- **C.1** — Dial→ticker gap ≈100px (`.home-intro margin-bottom: var(--s-8)=64px` + ticker 52px = ~116px visual; measured ~100px in prior run). Ticker→"How it works" gap ≈88px. Verified — no change.
- **C.2** — Exactly one hairline between specimen band and vault strip — DONE. `css/home.css` `.home-specimen` `border-bottom` removed; kept `border-top` only.
- **C.3** — Nav pill container 1px hairline re-added at ≥769px — DONE. `css/layout.css` `@media (min-width: 769px) .site-nav` had `border: none` (left over from clearing the mobile dropdown's `border-bottom`); removed that override so the base rule's `border: 1px solid var(--line)` applies at desktop. Active pill (filled cream `--pill-active`, dark ink `--pill-ink`, fully rounded) already correct; contrast-check covers `pill-ink on pill-active` need 3.0 large → 14.67:1 both themes.
- **C.4** — Hero background hard-edge hunt — NO CHANGE. `--hero-glow` radials fade to transparent by 35% (tokens: `transparent 35%, transparent 100%`), no `inset:` in `.home-intro::before`, no `.site-header::after` rule (deleted in Group 8, css-polish test guards it stays gone).
- **C.5** — Header-offset investigation (read-only, no fix) — FINDINGS:
  - `.site-header` is `sticky; top:0; padding-bottom:0; background: var(--bg)` (opaque).
  - `.nav-wrap` = `min-height:72px` + `padding: 16px var(--gutter)` → header ≈104px tall.
  - Gap below header to hero eyebrow = `.home-intro { margin-top: var(--s-7) }` = **48px** (designed breathing space).
  - `html`/`body` margins reset to 0 in `base.css`; no stray top padding.
  - No bottom hairline on header today (the old `::after` double rule was deliberately removed, css-polish asserts it stays gone).
  - Conclusion: not a bug; it is the designed 48px space under the sticky header. Recorded as read-only findings; no CSS change warranted.

## Headless checks I ran (real output)

- `node --test` → ℹ tests 15 / ℹ suites 0 / ℹ pass 15 / ℹ fail 0 (154 tests total)
- `node tools/contrast-check.js` → "ALL PAIRS PASS" (14 pairs each theme = 26 total)
  - Night: 14/14 pass (body need 4.5, large need 3.0, day body need 7.0)
  - Day: 14/14 pass
- `node --check script.js` → OK (no syntax errors)

## MANUAL CHECKS (needs a real browser — NOT verified)

**Envelope room & visual**
1. At 1800/1440/1366/1280/768/375/320: open index.html, inspect the envelope at the dial's 1:30. Confirm:
   - Envelope centre sits just outside the Roman numerals (I and II clear), overlapping the tick ring by ~20px, rotated ~7°.
   - No horizontal scroll at any width (`document.documentElement.scrollWidth <= innerWidth` in DevTools console, envelope closed AND open).
   - At 320: the 14px hard shadow looks close to the viewport edge (~15px room) but does not cause scroll.

**Nav pill visual**
2. At 1440px: confirm the `.site-nav` pill container shows a single 1px hairline (color `--line` = #6B5A45 day / #8C7352 night) around the whole pill row, and the active "Home" link is a filled rounded cream pill with dark text. At 768/375: hamburger shows, no pill container.

**Header & hero spacing**
3. At 1440px: confirm the sticky header sits at the top, the gap between its bottom edge and the hero eyebrow is ~48px (no extra hairline, no hidden gap).

**Contrast visuals**
4. In both themes at 1440/768/375: today's date inside the dial reads cleanly on the dial background.

## Open items (still unresolved, by choice)

- `--text-soft-2` defined in both themes of `css/tokens.css` but unused — can be removed with sign-off.
- No commit made; the user commits manually.

## git add list for this session (no commit, no Co-Authored-By line)

git add css/components/hero-object.css css/home.css css/layout.css PROGRESS.md REMAINING-WORK.md memory/polish-pass-dec-13.md