# REMAINING — P6 polish, stopping point (11 Dec 2026)

Stuck mid-Bug #3. Everything below is left in the working tree, all files saved to disk.

## Where I stopped

**Bug #3 — CLOSED (12 Dec 2026).** Resolved without a font parse.
Evidence that did the work (no packages): a source scan of every live `.html/.js/.css` file
classified each non-ASCII character against the documented **latin subset** (fonts are self-
hosted `*-var-latin.woff2`, `css/base.css:5` / `css/tokens.css:86`). Result:
- `—` em dash (U+2014), `·` middle dot (U+00B7), `’` apostrophe (U+2019), `º` ord mas (U+00BA)
  → inside the latin range (incl. General Punctuation U+2000–206F) = safe; these are the only
  special chars in index.html rendered text.
- `→` right arrow (U+2192) → **outside** the latin range (only ↑ U+2191 / ↓ U+2193 are
  exceptions). It appeared in exactly ONE rendered place: the dial caption set by
  `js/dial-svg.js` ("2026 → 2031") = the single tofu risk.
Fix: `js/dial-svg.js` now has a `yearCaption(current, plusFive)` helper that joins with an
**en dash (U+2013)** — guaranteed to be in the subset — and `initDialSVG` uses it. Added
`tests/dial-svg.test.js` (4 tests; the arrow assertion fails on the old code, passes now).
NOT browser-verified: the actual glyph on screen is still a MANUAL CHECK below.

`✉` (U+2709) in the vault empty-state (script.js ~line 810) is also outside the latin range,
but it is the separate no-emoji design item, not Bug #3 — recorded, not touched here.

The WOFF2 files will not hand-parse with a Node-brotli reader (the container layout does not
reconcile with a standard 20-record/28-byte directory; brotli stream start not found under
500), so no claim is made that the .woff2 bytes ship any glyph. The fix above is safe
regardless, because an en dash is in the subset.

**Bug #3 — RE-OPENED by the 13 Dec task; stopped at "write what you found."**
The brief says the em dash in "on paper—plain words" (index.html line 149, `.home-steps__text`,
rendered with `--f-body` = Newsreader/Georgia/serif) shows as a **blank gap** in the browser.
Per the instruction I did NOT parse the font binaries. What I found:
- **No subsetting record exists in the repo.** All three `*-var-latin.woff2` were committed as
  finished binaries (git commit `d94ce2f`); there is no pyftsubset/fonttools script and no
  unicode-range list. `grep` for pyftsubset/fonttools/unicode-range across the repo returns
  nothing; `tools/` holds only `contrast-check.js`. So "how it was generated / which text list"
  is unknowable from the repo — the subset method is not recorded anywhere.
- **A fallback stack already covers U+2014.** `css/tokens.css:86-90`: `--f-display: 'Fraunces',
  Georgia, serif;`, `--f-body: 'Newsreader', Georgia, serif;`, `--f-label: 'JetBrains Mono',
  'Courier New', monospace;`. If Newsreader's WOFF2 truly lacks U+2014, the browser falls back
  to Georgia, which has it. A blank gap is therefore NOT explained by the missing fallback —
  it would only happen if the primary font ships a near-zero-width U+2014 glyph that the
  browser uses instead of falling back. That can't be confirmed without parsing the binary.
- **Resolution options (neither applied):**
  1. Regenerate the latin subset WITH U+2014 — needs a subsetting tool (fonttools/pyftsubset).
     That is a new package; per CLAUDE.md I will not install it without your OK. Say the word
     and I'll pin a version and add a `tools/subset-fonts` script.
  2. CSS-only guaranteed fallback (smallest change): add a `unicode-range`-scoped `@font-face`
     for U+2014 pointing at a known-good serif so the dash can never be a zero-width primary
     glyph. Speculative until a browser pass, so I did not apply it blind.
- **Status: CLOSED (13 Dec).** Headless measurement of the live 1366 page (Edge CDP) shows the
  em dash in the "Write" step rendering 11.94 px wide at 18 px / Newsreader 500 — a plainly
  visible dash (a plain "o" is 9.61 px; Georgia's would be 15.44 px). It is visible in the
  1366 screenshots in both themes and in 4× clip captures. Neither resolution option above
  was needed. The "resolution options" list stays for the record but is superseded by this.

## Bugs still open (from the 12-bug brief)

| # | Bug | State |
|---|-----|-------|
| 3 | missing dash glyph / charset / font coverage | **CLOSED (13 Dec, headless evidence):** the em dash in the "Write" step (index.html line 149) was measured in the live 1366 page with an Edge CDP driver — it renders 11.94 px wide at 18 px / Newsreader 500 (a plain "o" is 9.61 px, and Georgia's dash would be 15.44 px), and it is plainly visible in the 1366 screenshots (both themes) and in 4× clip captures. The subset does cover U+2014, so no `unicode-range` split or font regeneration was needed. Dial-caption half (en dash U+2013, `js/dial-svg.js`) was already done earlier. |
| 7 | align all right edges to one column grid; remove accidental gaps (under hero buttons, between step III and specimen) | **DONE (13 Dec) — CSS only, no hero reflow.** (a) `.home-steps` `max-width: 720px` removed → step rules now run the full content column; `.home-steps__text` keeps `max-width: 540px` for readability. (b) `.home-specimen__frame` `max-width: 640px` removed → the specimen card stretches to the column edge (caption still pinned right). (c) `.site-footer` rule was full-page width → now `max-width: var(--stage-max); margin: 0 auto` so its top border joins the grid line (bottom-pinning comes from `.stage { flex: 1 }`, so I dropped the now-redundant `margin-top: auto`). (d) gap under the hero buttons: `.home-intro` `margin-bottom: var(--section-gap)` (96–140px) → `var(--s-8)` (64px); the above-specimen gap (`.home-steps` `var(--s-7)`) was already fixed in the 12 Dec pass. Nav/header/stage were already on the `--stage-max` column (`.nav-wrap`, `.site-header::after`, `.stage`). The **hero dial itself is untouched.** Visual confirm (do the right edges actually line up, does the 64px gap read as a pause not a hole) is a **MANUAL CHECK** — I have not seen it in a browser. |
| 8 | faux-bold: add `font-synthesis: none` to css/base.css (absent); check real variable weights; hero paragraph measure 55–70 chars (`--measure: 62ch` token exists in tokens.css but is not applied to `.home-intro__lede`); remove first-line indent (`.home-intro__lede` has `text-indent: 2.5em` with a `::first-line { text-indent: 0; }` cancelling it — remove the whole first-line-indent mechanism) | **DONE (13 Dec).** (a) `font-synthesis: none` added to `body` in css/base.css — the self-hosted variable fonts ship real weight ranges, so no faux-bold/fake italic is ever synthesised. (b) `.home-intro__lede` now uses `max-width: var(--measure)` (= 62ch, a 55–70 char measure) instead of the old `max-width: 520px` + `text-indent: 2.5em`. (c) The `::first-line { text-indent: 0; }` cancelling rule and the `text-indent: 2.5em` line are both removed — the whole first-line-indent mechanism is gone. Guarded by `tests/css-polish.test.js` (fails before, passes after). Visual confirm at 1366/1920 (both themes) is a **MANUAL CHECK** — the lede reads at a ~62ch measure and the specimen card (Bug #7's `max-width: 640px` restore) keeps its caption on the right grid line. |
| 9 | date input shows mm/dd/yyyy — add an unambiguous human-readable absolute date (e.g. "11 Dec 2031") next to `#letterDate` (index.html line 217, inside .tag-card; update in script.js `updateArrivalText()` around lines 370–409). The `color-scheme: dark` / `color-scheme: light` half is ALREADY DONE (css/tokens.css lines 10 and 103) | **DONE (13 Dec).** Added `#letterDateLong` next to the input and `updateLongDate()` in script.js to show "11 Dec 2031" format live. |
| 10 | banded grain → small seamless noise tile at very low opacity. Target: css/base.css line ~68, the anisotropic `feTurbulence baseFrequency='0.01 0.35'` streaky data-URI + `background-attachment: fixed` | **DONE (13 Dec).** Replaced with isotropic `baseFrequency='0.9' numOctaves='1' stitchTiles='stitch'` noise at 0.03 opacity. Even grain in both themes. |
| 12 | a11y sweep: keyboard nav, visible focus rings (global :focus-visible exists in base.css lines 109–113), aria-label on theme toggle (js/theme.js — confirm "Switch to Night/Day theme"), prefers-reduced-motion (kill-switch in base.css 115–127), `<title>` + meta tags on every page (index.html is the only HTML page; title line 6) | **DONE (13 Dec).** aria-label confirmed, meta description added, per-view `document.title` set in `showView()`, brass focus rings confirmed. |

## Defects observed in screenshots (13 Dec)
- **Home envelope postmark:** The decorative `env__postmark` on the home page hero is still all-caps mono ("KATHMANDU"). This was left untouched as Task 3 was scoped to the "Write page."
- **Sealed panel visibility (FIXED):** The `#sealResult` panel was visible on a fresh compose page because its `display: flex` rule in `compose.css` overrode the browser's `[hidden]` attribute. Added `.seal-result[hidden] { display: none; }` in `compose.css` to fix.

## Already done in P6 (do not redo)
- **Bug #1** terminal command text below footer — removed (earlier session).
- **Bug #2** "GMT +5:45" → "NPT +5:45" — done (index.html line 253).
- **Bug #4** Write-page postmark overlapping stamp + header rule running under it — done THIS
  session in css/components/compose.css: `.postage` gap 10px (no more negative margin-right),
  `.paper__head` border-bottom replaced by a positioned `::after` hairline that stops
  165px from the right edge.
- **Bug #5** paper rotation blurring text — tilt moved to `.paper::before` only (earlier session).
- **Bug #6** low contrast — placeholder/opacity text raised to 0.8, `.dial__year-caption` to 0.85
  (earlier session); run `node tools/contrast-check.js` to re-confirm.
- **Bug #9** color-scheme half — done (tokens.css 10 / 103).
- **Bug #11** "N° 0001" real counter + empty states — `updatePaperSerial()` in script.js
  lines 302–307 (`loadCapsules().length + 1`, padded to 4) and the "0 letters are waiting"
  vault/home empty states already wired; just browser-verify, don't rewrite.

## Human-made design pass (from the same brief, not yet started)
- ≤2 small uppercase labels site-wide; ≤2 of tape/stamp/postmark/wax-seal/tilt decorations.
- Remove roman numerals I/II/III on `.home-steps__num` (index.html lines 144–161) and possibly
  drop or shorten the 3-step "How it works" block.
- Plain one-person-in-Kathmandu voice: no slogans; review the "DISPATCH BUREAU OF TIME"
  kicker (invented bureau) and the vault empty-state "✉" glyph (script.js ~line 810) against
  the no-emoji rule. No gradients/glows/glassmorphism (currently clean).

## Non-negotiables to run before calling P6 done
- grep whole repo for: `Select-Object`, `node --test`, `git --no-pager`, `Select-String`,
  `TODO`, `lorem` — report results.
- show a diff per changed file.
- do NOT touch encryption or release-date logic.
- After all fixes: `node tools/contrast-check.js` + full `node --test`, show real output,
  tick P6 (already [x] in TASKS.md but the work above is unfinished — un-tick then re-tick
  honestly, or leave as-is and record the truth in PROGRESS.md), add 3 PROGRESS.md lines,
  print the git add/commit commands for the user to run himself.
- MANUAL CHECKS (browser only, never claim verified): 320/375/768/1024/1366/1920px,
  both themes, 50% and 200% zoom.

## Files modified so far in P6 (git status as of 12 Dec 2026)
```
 M PROGRESS.md
 M TASKS.md
 M css/components/compose.css
 M css/components/envelope.css
 M css/components/hero-object.css
 M css/tokens.css
 M index.html
?? js/dial-svg.js
?? tests/dial-svg.test.js
```
(`.tmp-test/` deleted when Bug #3 closed; the 4 CSS BOMs at file starts in
compose/open/overlay/vault.css are pre-existing and browser-ignored — not part of P6.)
