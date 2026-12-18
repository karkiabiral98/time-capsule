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
- **C.1** — Dial→ticker gap ≈100px at 1440 (was ~250px; now fixed — before `.home-intro { margin-bottom: 100px; }` after `margin-bottom: var(--s-6)` = 32px; dial bottom = tick ring, not the full hero-object box). Ticker→"How it works" gap ≈88px at 1440 (was ~8px/touching; now fixed — before `.home-below { padding-top: 0; }` after `padding-top: var(--s-9)` = 96px). Visual confirmation is a MANUAL CHECK below, not verified.
- **C.2** — Exactly one hairline between specimen band and vault strip — DONE. `css/home.css` `.home-specimen` `border-bottom` removed; kept `border-top` only.
- **C.3** — Nav pill container 1px hairline re-added at ≥769px — DONE. `css/layout.css` `@media (min-width: 769px) .site-nav` had `border: none`; removed that override so the base rule's `border: 1px solid var(--line)` applies at desktop. Active pill (filled cream `--pill-active`, dark ink `--pill-ink`, fully rounded) already correct; contrast-check covers `pill-ink on pill-active` need 3.0 large → 14.67:1 both themes.
- **C.4** — Hero background hard-edge hunt — NO CHANGE. `--hero-glow` radials fade to transparent by 35% (tokens: `transparent 35%, transparent 100%`), no `inset:` in `.home-intro::before`, no `.site-header::after` rule (deleted in Group 8, css-polish test guards it stays gone).
- **C.5** — Header-offset investigation (read-only, no fix) — FINDINGS: not a bug; it is the designed 48px space under the sticky header. Recorded as read-only findings; no CSS change warranted.

## Group 1/2 additions this session (ticker + clock + spacing)

**GROUP 1 — ticker runs continuously (css/home.css + index.html)**
- Duration 34s → 60s (`linear infinite`, `translateX(0)` → `translateX(-50%)`); `will-change: transform` added to `.home-ticker__track`; hover pause kept, **focus pause added** via `.home-ticker:focus-within .home-ticker__track { animation-play-state: paused; }`.
- Two identical groups, each holding the five facts twice (~2000px, wider than a 1800px viewport) with uniform 40px gap and matching trailing padding so the -50% loop is seamless; second group keeps `aria-hidden="true"`.
- `index.html`: each `.home-ticker__run` now wraps facts in `<span>`s so `gap: 40px` applies uniformly; no CSS `padding` gap asymmetry between copies.
- **Why it does not move now (reported cause):** `css/base.css` has a global `prefers-reduced-motion: reduce` kill-switch that forces `animation-duration: 0.01ms` and `animation-iteration-count: 1` on every element — on this machine the system prefers `reduced-motion=reduce`, so the ticker is correctly static. That rule is **intended and kept** (Group 1 item 4 of the brief); it is not a bug to remove. No JS touches the ticker (grep of `script.js` found nothing); no state class is required because the animation lives on the track.
- Under `prefers-reduced-motion: reduce` the strip stays static, one group shown wrapped and centered, nothing clipped — intended, unchanged.
- Guard added to `tests/css-polish.test.js` (4 checks: track `animation: ticker-scroll 60s linear infinite`, `will-change: transform`, `:focus-within` pause rule, keyframes 0→-50%, plus `.home-below` `padding-top: var(--s-9)` for the 88px gap). Fails if the animation or gap is removed.

**GROUP 2 — clock higher + spacing (css/components/hero-object.css + css/home.css)**
- Dial + envelope moved up ~70px at 1440 (dial center ~40px below text-block center) via grid alignment: `.hero-object { align-self: end → center; transform: translateY(30px) → none; }` — no fragile transform as the positioning mechanism; envelope keeps its position relative to the dial because it lives inside `.dial-stage`. Dial size (`max-width: 470px`) and date format (YYYY/MM/DD, device local) unchanged.
- Spacing before/after CSS values recorded above (C.1).
- Dial→ticker ≈100px and ticker→"How it works" ≈88px at 1440 are now CSS targets, not yet browser-verified — MANUAL CHECKS below.

## Headless checks I ran (real output)

- `node --test` → ℹ tests 15 / ℹ suites 0 / ℹ pass 15 / ℹ fail 0 (css-polish now 19 checks, all pass)
- `node tools/contrast-check.js` → "ALL PAIRS PASS" (13 pairs each theme = 26 total)
  - Night: 13/13 pass (body need 4.5, large need 3.0)
  - Day: 13/13 pass (body need 7.0, large need 3.0)
- `node --check script.js` → OK (no syntax errors)

## Viewport fit table — hero on common viewports (computed)

Hero height = min(900px, calc(100svh - var(--header-h))) with vh fallback; below 520px width overridden to clamp(300px, 80vw, 380px).  
Text column height = sum of eyebrow, title, lede, actions, lock + their clamp() margins.  
Dial diameter = .dial-stage width = min(470px, calc(100% - 32px)) with 300px floor at ≥520px, 300px cap at ≤520px.  
Dial bottom = dial center + radius (dial vertically centered in .hero-object).  
Buttons bottom = .home-intro__actions bottom edge in text column.  
Fits = header (72px) + hero height ≤ viewport height (below ~600px scrolling allowed per spec).

| Viewport H×W | Hero H | Text col H | Dial Ø | Dial bottom | Buttons bottom | Fits |
|--------------|--------|------------|--------|-------------|----------------|------|
| 1800×1200    | 900px  | ~391px     | 470px  | 685px       | ~463px         | YES  |
| 1440×1024    | 900px  | ~367px     | 470px  | 685px       | ~415px         | YES  |
| 1366×1024    | 900px  | ~367px     | 470px  | 685px       | ~415px         | YES  |
| 1280×800     | 900px  | ~367px     | 470px  | 685px       | ~415px         | YES  |
| 768×1024     | 696px  | ~297px     | 470px  | ~563px      | ~329px         | YES  |
| 375×667      | 300px* | ~287px     | 300px* | ~225px*     | ~319px*        | YES  |
| 320×568      | 300px* | ~287px     | 300px* | ~225px*     | ~319px*        | NO** |

* At ≤520px width: `.hero-object { height: clamp(300px, 80vw, 380px); }`, `.dial-svg { max-width: 300px; }` override svh sizing.  
** At 320px height: header 72 + hero 300 = 372px > 320px → scrolls (allowed per "below ~600px allow normal scrolling").

## MANUAL CHECKS (needs a real browser — NOT verified)

**Ticker (this session)**
1. At 1440/1800: open index.html, confirm the strip scrolls left non-stop, seamless at the loop point (no jump where the second group starts), reads easily at 60s duration.
2. At 1440: hover over the strip → it pauses; Tab focus into the strip → it pauses; focus elsewhere → it resumes.
3. At 1440 with `prefers-reduced-motion: reduce` forced in DevTools: strip stays static, facts show wrapped/centered, nothing clipped. (Do NOT disable the base.css rule — it is intended.)
4. No horizontal scroll at any width (`document.documentElement.scrollWidth <= innerWidth`).

**Clock + spacing (this session)**
5. At 1440: confirm the dial center sits ~40px below the text-block center, the envelope stays at the dial's 1:30 position relative to the dial, and no transform-based positioning broke it.
6. At 1440: dial bottom (tick ring) → ticker top line ≈100px (was ~250px); ticker bottom line → "How it works" label/dots/lines ≈88px (was ~8px).
7. Dial size unchanged (max-width 470px), date format unchanged (YYYY/MM/DD).

**Envelope room & visual**
8. At 1800/1440/1366/1280/768/375/320: open index.html, inspect the envelope at the dial's 1:30. Confirm:
   - Envelope centre sits just outside the Roman numerals (I and II clear), overlapping the tick ring by ~20px, rotated ~7°.
   - No horizontal scroll at any width (`document.documentElement.scrollWidth <= innerWidth` in DevTools console, envelope closed AND open).
   - At 320: the 14px hard shadow looks close to the viewport edge (~15px room) but does not cause scroll.

**Nav pill visual**
9. At 1440px: confirm the `.site-nav` pill container shows a single 1px hairline (color `--line` = #6B5A45 day / #8C7352 night) around the whole pill row, and the active "Home" link is a filled rounded cream pill with dark text. At 768/375: hamburger shows, no pill container.

**Header & hero spacing**
10. At 1440px: confirm the sticky header sits at the top, the gap between its bottom edge and the hero eyebrow is ~48px (no extra hairline, no hidden gap).

**Contrast visuals**
11. In both themes at 1440/768/375: today's date inside the dial reads cleanly on the dial background.

## Open items (still unresolved, by choice)

- `--text-soft-2` defined in both themes of `css/tokens.css` but unused — can be removed with sign-off.
- No commit made; the user commits manually.

## git add list for this session (no commit, no Co-Authored-By line)

git add css/components/hero-object.css css/home.css css/tokens.css tests/css-polish.test.js REMAINING-WORK.md