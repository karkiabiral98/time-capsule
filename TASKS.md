SUPERSEDED by CLAUDE.md. Do not follow the old P1-P3 list.

DESIGN SUPERSEDED (this run): P4/P5 "Vintage" look (cream/navy/burgundy, radius 0, layered ink shadow) is now replaced by the dusk lo-fi re-skin in css/ + js/theme.js. P6 "Polish" stays the next open task.

# Time Capsule — Phases

## DECISIONS CUT — read before proposing features

- **Mood tags — cut.** Pure decoration: no effect on the letter, the vault, or the open view. Not to be revived.
- **Email delivery — cut.** No backend, so this site cannot send mail. The only honest "write to someone else" is a mailto handoff: a button that opens the visitor's own mail app with the letter text, labelled exactly as that. Build nothing that implies the site sends mail.
- **Photo attach — kept, with limits.** One photo per letter; downscaled to a 1200px long edge; under 250KB after compression; a plain, specific message when storage is full (never silent); labelled on the sheet as a photo in the letter, not as an upload.

- [x] **P1** — Consolidate CSS: single token source (tokens.css), classify legacy-compose.css rules, remove duplicates, add file headers
- [x] **P2** — Photo attach done, timers done, email cut, moods cut
- [x] **P3** — Export / import JSON backup
- [x] **P4** — Vintage redesign: Write page
- [x] **P5** — Vintage redesign: Vault / Home / About / Open
- [x] **Core libs** — crypto.js (AES-GCM), link.js (share links), store.js (localStorage/ServerStore) + tests (34/34 pass)
- [x] **P6** — Polish
