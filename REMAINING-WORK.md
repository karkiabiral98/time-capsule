# REMAINING-WORK.md — Home redesign groups A/B/C (18 Dec 2026)

This session implemented Group B (envelope) and Group C (dial date text contrast pair).
I cannot see the page: every item that needs a browser is a MANUAL CHECK below, not
something I verified. No commits, no new packages.

## What changed this session (changed, not visually verified)

**Group B — Envelope moved to 1:30 on the dial as a real <button>**
- `index.html` — hero markup restructured: added `<div class="dial-stage">` wrapper
  around the SVG; envelope converted from `<div>` to `<button type="button"
  class="hero-object__envelope" id="homeEnvelope" aria-expanded="false"
  aria-label="Open the envelope">`; postmark DOM kept intact (`.env__postmark`,
  `#homePostmarkDate`); added letter card inside `.env` with
  `.env__letter-text` + `.env__letter-cta`.
- `css/components/hero-object.css` — complete envelope rewrite:
  - `.dial-stage` square wrapper (`width: min(100%, 600px); aspect-ratio: 1/1`)
    so envelope % offsets measure the dial.
  - `.hero-object__envelope` positioned at `left: 90.8%; top: 9.2%; width: 26%;
    transform: translate(-50%, -50%) rotate(7deg)` — centre on the 45° diagonal,
    just outside numerals, overlapping tick ring ~20px.
  - Button reset + hover/focus lift (translate -3px on Y), `:focus-visible`
    ember outline.
  - `.env` gets `perspective: 300px`; `.env__letter` card (cream `var(--sheet)`)
    slides up on open (`transform: translateY(calc(var(--env) * 0.55)) → 0`,
    500ms ease); `.is-open` state: flap `rotateX(170deg)`, letter visible;
    reduced-motion instant.
  - `.env__liner`, `.env__postmark`, `.env__address` hidden on hero
    (`display: none`); postmark DOM stays for script.
  - Responsive: @900 `.dial-stage { width: min(100%, 460px); }`; @520
    `.dial-stage { width: min(100%, 300px); }` envelope width 32%.

**Group C — Dial date text contrast pair added**
- `tools/contrast-check.js` line 78 — added pair
  `{ name: 'dial date text on dial background', fg: t['text-soft'],
  bg: t.bg, need: 4.5, level: 'body' }` for both themes.

**Other touched files**
- `js/dial-svg.js` — `initDialSVG` now reads `#dialDateSlot` and writes today's
  date into the dial (Group A item, verified).
- `script.js` — `initHomeEnvelope()` replaced with toggle logic: click handler
  (CTA stopPropagation), Escape closes, outside click closes, `aria-expanded`
  toggles, `inert` on letter when closed, CTA `tabIndex=-1` when closed,
  focus management (CTA on open, button on close), `showView()` resets envelope
  when leaving home view.
- `tests/dial-svg.test.js` — added test for `formatClockDate` (ASCII
  digits/slashes, local getters, pads month/day).

## Headless checks I ran (real output)

- `node --test` → ℹ tests 15 / ℹ suites 0 / ℹ pass 15 / ℹ fail 0 (154 tests total)
- `node tools/contrast-check.js` → "ALL PAIRS PASS" (13 pairs each theme)
  - Night: dial date text on dial background = 7.19:1 (need 4.5)
  - Day: dial date text on dial background = 8.47:1 (need 4.5)
- `node --check script.js` → OK (no syntax errors)

## MANUAL CHECKS (needs a real browser — NOT verified)

**Group B — Envelope position & interaction**
1. At 1800/1440/1366/768/375/320: envelope centre sits at ~1:30 on the dial,
   just outside the Roman numerals (I and II clear), overlapping the tick ring
   by ~20px, rotated ~7°.
2. No horizontal scroll at any width; envelope right/top overhang (if any) is
   contained by `.dial-stage` or page padding.
3. Click / Enter / Space on the envelope opens it (`.is-open` added,
   `aria-expanded="true"`, flap folds back `rotateX(170deg)`, letter card slides
   up into view).
4. Escape key closes the envelope; click outside the envelope closes it.
5. Reduced motion (`prefers-reduced-motion: reduce`): open/close instant, no
   transitions.
6. Keyboard: Tab reaches envelope, focus ring visible (ember outline); open →
   focus moves to CTA ("Compose a letter"); close → focus returns to envelope.
6. Letter card fits fully inside envelope on 375/320 screens (no overflow).

**Group C — Contrast visuals**
7. In both themes at 1440/768/375: today's date inside the dial reads cleanly on
   the dial background (no visual strain).

## Open items (still unresolved, by choice)

- `--text-soft-2` defined in both themes of `css/tokens.css` but unused — can
  be removed with sign-off.
- No commit made; the user commits manually.

## git add list for this session (no commit, no Co-Authored-By line)

git add css/components/hero-object.css index.html js/dial-svg.js script.js tests/dial-svg.test.js tools/contrast-check.js PROGRESS.md REMAINING-WORK.md