# REMAINING-WORK.md — Time Capsule redesign (17 Dec 2026)

## What I changed this session and which files

**Session goal (bug report):** collapse two header bars into ONE sticky header and fix horizontal overflow. No commits — user will run `git add`/`git commit`.

### `index.html`
- Removed `<nav class="home-nav">` — the duplicate bar (logo + Home/Write/Vault/Colophon buttons) that sat in the middle of the page overlapping `.home-specimen`.
- Moved the 4 nav links into `<header class="site-header">` inside `.nav-wrap`, wrapped in `<nav class="site-nav" aria-label="Main navigation">`, between brand (left) and `.header-tools` (right).
- Added `data-view="home" | compose | vault | about` to each `.nav-link` so they wire to `showView()` in script.js.

### `css/layout.css`
- `.site-header` z-index: `10 → 100` (stays above content).
- `.nav-wrap`: added `flex-wrap: wrap` so nav doesn't squeeze tools off-screen.
- `.site-nav`: `order: 1`. `.header-tools`: `order: 2`.
- Mobile breakpoint raised `700px → 768px`.
- Added `@media (min-width: 769px)`: `.site-nav` shows as a static row; `.nav-toggle` hidden.

### `css/home.css`
- `.home-ticker`: removed `width: 100vw`, `position: relative`, `left: 50%`, `right: 50%`, negative margins — now plain `width: 100%` inside document flow (no viewport overflow).
- `.home-specimen__frame`: removed `transform: rotate(-2deg)` — card no longer extends past viewport edges.

### `css/base.css` (confirmed, not changed this session)
- `html` and `body` already use `overflow-x: clip` (not `hidden`) — verified present, not `overflow-x: hidden` anywhere.

## Verification done (headless, NOT a real browser)
- `node tools/contrast-check.js` — ALL PAIRS PASS (22 pairs).
- `node --test` — 14 suites, 105 tests, 0 failures.
- `node --check script.js` — OK.

## What is NOT verified (anything I did not check in a real browser)
Everything visual:

1. **ONE sticky header only** at the top — logo left, Home/Write/The Vault/Colophon pill, theme toggle right.
2. **Nav visible at ≥769px**; hamburger appears under 768px; clicking hamburger opens vertical menu.
3. **Header stays sticky at top** when scrolling; scroll-progress line fills on scroll.
4. **No horizontal scroll** — `document.scrollWidth === innerWidth` at 320 / 768 / 1280 / 1366 / 1920.
5. Specimen card no longer rotated; ticker band sits flush between hero and steps.
6. All responsive breakpoints at 320/768/1280/1366/1920px, both themes.

## Open items

1. **Restore specimen card tilt** to about -2deg — the mockup has it tilted (removed this session because it overflowed; needs a containment fix that keeps the tilt without overflow).
2. **Console error `unlock.js:54`** — "root is not defined".
3. **Console error `postmark-date.js:1`** — "Unexpected token 'export'".
4. **Visual differences from mockup** (none investigated yet):
   - Glow rectangle behind the dial.
   - Dial size.
   - Envelope drawing.
   - Hands over the envelope.
   - Full step copy.
   - Letter-spacing on headings.
   - Vault strip layout and pill button.
   - Footer wrapping.
   - Nav pill style.
   - Signature and rule on the specimen card.
   - Empty space below the footer.

## Stopping point

STOP HERE. Wait for the user before doing anything else. No commits made; `git add`/`git commit` left to the user per their instructions.
