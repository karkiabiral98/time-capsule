# REMAINING-WORK.md — home redesign groups 1–9 (18 Dec 2026)

This session worked groups 1–9 of the pasted task. I cannot see the page: every item
that needs a browser is a MANUAL CHECK below, not something I verified. No commits, no
new packages.

## What changed this session (changed, not visually verified)

- Group 1 — hero text column 46% of the row; button + "Visit the vault" nowrap, arrow
  on the same row: `css/home.css` (.home-intro, .home-intro__actions).
- Group 2 — ticker and specimen band full-bleed; specimen card max 580px inside a
  1200px inner grid: `css/home.css` (.home-ticker, .home-specimen, new
  .home-specimen__inner), `index.html`.
- Group 3 — hands over the envelope, pivot at dial center, thin ember second hand:
  `css/components/hero-object.css` (.hero-object__dial).
- Group 4 — grey-beige envelope, darker V flap, two fold lines, ember seal with
  highlight, hard shadow; tiny top-left text hidden: `css/components/hero-object.css`
  (.env, .env__flap, .env__face, .env__seal, .env__address), `css/tokens.css`
  (--env-body, --env-flap, --env-fold).
- Group 5 — step-free hero glow, ~100px gap between dial and ticker:
  `css/home.css` (.home-intro::before, .home-intro margin-bottom), `css/tokens.css`
  (--hero-glow both themes).
- Group 6 — vault strip: two stacked left-aligned lines next to the 0: `css/home.css`
  (.home-vault, .home-vault__figure, new .home-vault__text), `index.html`.
- Group 7 — outlined pill nav, uppercase 12px / 0.15em, active filled CREAM pill:
  `css/layout.css` (.site-nav, .nav-link, .nav-link.is-active), `css/tokens.css`
  (--pill-active, --pill-ink), `tools/contrast-check.js` (pill pair mirrored in both
  themes).
- Group 8 — plain tan rule under the header removed; the ember scroll progress line
  kept: `css/layout.css` (removed .site-header::after), `tests/css-polish.test.js`
  (old guard rewritten to the new spec — it now asserts the rule is gone and the
  ember fill remains; a new hasRule helper was added. No test was weakened).
- Group 9 — Write / The Vault / Colophon theme parity: every functional color in
  those views already reads a design token in both themes (checked). Five decorative
  tints/rings that hard-coded the NIGHT value were switched to `color-mix()` over
  tokens, so the light theme follows too:
  - `css/home.css` — .home-intro__dot ring → color-mix(var(--ember) 12%).
  - `css/components/vault.css` — .capsule__badge--waiting/--sent wash →
    color-mix(var(--brass) 10%); .capsule__badge--ready wash →
    color-mix(var(--sepia) 14%); .vault__timeline-node.is-today ring →
    color-mix(var(--ember) 25%).
  - `css/components/compose.css` — .seal-result__link wash →
    color-mix(var(--sepia) 10%).
  - `tests/css-polish.test.js` — new "theme parity (Group 9)" guard (15 checks now).
  - Focus rings, aria-labels, view titles (VIEW_TITLES in script.js) and the meta
    description are intact and unchanged.

## Headless checks I ran (real output)

- `node --test` → ℹ tests 14 / ℹ pass 14 / ℹ fail 0.
- `node tests/css-polish.test.js` → "css-polish: 15 checks passed".
- `node tools/contrast-check.js` → "ALL PAIRS PASS" (12 pairs, night + day;
  pill-ink on pill-active 14.67:1 in both themes).

## MANUAL CHECKS (needs a real browser — NOT verified)

1. Group 1: at 1440 the text column is ~510px wide; the button and the
   "Visit the vault" link share one row with the arrow right after the text; below
   900px they may stack.
2. Group 2: ticker and specimen band reach the physical screen edges; no horizontal
   scroll; the specimen card stays inside the 1200px container and the band.
3. Group 3: hands sit over the envelope, pivot at the dial center; the second hand is
   the thin ember one; with reduced motion the second hand stays hidden.
4. Group 4: grey-beige envelope with a clearly darker V flap, two lower fold lines,
   round ember seal with a small highlight, hard dark shadow; the tiny top-left text
   lines are not visible.
5. Group 5: no visible tone step in the hero glow (both themes); ~100px of space
   between the dial and the ticker at 1440.
6. Group 6: the two stacked left-aligned lines sit next to the big 0.
7. Group 7/8: nav links in a 1px outlined pill, uppercase 12px; active link a filled
   cream pill with dark text; no tan rule under the header; the ember scroll line
   still works.
8. Group 9: in DAY theme, the vault badge washes, the timeline "today" ring, the
   seal-link wash on the Write view, and the intro dot ring all follow the day
   palette instead of staying night-colored.

## Open items (still unresolved, by choice)

- `--text-soft-2` is defined in both themes of `css/tokens.css` but no stylesheet
  uses it. Can be removed with a sign-off.
- `js/postmark-date.test.js` (broken duplicate at the js/ root) was flagged for
  `git rm` in an earlier session. A check this session found no such file (only
  `tests/postmark-date.test.js` exists) — confirm with `git status` before assuming
  it was already removed in a commit.
- No commit has been made; the user commits manually.

## git add list for this session (no commit, no Co-Authored-By line)

git add css/home.css css/tokens.css css/layout.css css/components/hero-object.css css/components/vault.css css/components/compose.css index.html tests/css-polish.test.js tools/contrast-check.js PROGRESS.md REMAINING-WORK.md
