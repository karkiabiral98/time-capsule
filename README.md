# Time Capsule

Write a letter to your future self, seal it, and it is delivered on the day you choose. Encrypted in your browser before it is ever sent.

https://karkiabiral98.github.io/time-capsule/

## How it works

- You write a letter and pick a date in the future.
- The letter is encrypted in your browser with AES-GCM (256-bit). A fresh random key is generated on your machine for each letter.
- That key never reaches the server. It lives only in the `#fragment` of your share link (the part after `/#/l/<id>.<key>`), which browsers do not send to the server.
- The server stores only `{ id, unlock_at, iv, ct }` — the letter's id, its unlock date, the initialization vector, and the ciphertext. It cannot read your letter.
- Supabase row-level security and a `SECURITY DEFINER` function are the only way to read a row. They release the ciphertext only once the server clock passes `unlock_at`; before that, `iv` and `ct` come back as `null`.
- You keep your private link. Anyone who opens it on or after the date can read it; before the date they see only a sealed placeholder.
- A sender's own readable copy of sealed letters is kept in the browser (see "Honest limitations").

## Honest limitations

- **Losing the link means losing the letter.** The key is in the link fragment. There is no recovery path, no reset, no account to look it up.
- **Anyone with the link can read it after the date.** The link itself is the secret. Share it only with the person you want to read it.
- **The unlock time is server time at 00:00 Asia/Kathmandu** (UTC+05:45). A letter unlocks at that instant, not at midnight in your local zone.
- **The sender's readable copy lives only in the browser's `localStorage`.** Clearing browser data removes it; it is not stored on the server in readable form.
- **There are no accounts.** Nothing ties a letter to a person or a login.
- **Free-tier hosting may be slow or paused.** Cold starts and occasional unavailability can happen; the app assumes the server is reachable when you open a link.
- **Abuse limits exist.** The server enforces a capacity guard and per-hour / per-network insert rate limits so the free tier cannot be flooded.

## Run locally

The app is static. Serve the repository root with any static server and open it over HTTP, not `file://`:

- VS Code: the Live Server extension, or "Open with Live Server".
- Command line: `npx serve` (or any static server pointed at the repo root).

Web Crypto requires a secure context, so open over `http://localhost` or HTTPS — not by double-clicking the file.

## Tests

No test runner or package install is needed; Node's built-in test runner is used:

```
node --test tests/*.test.js
node tools/contrast-check.js
```

`tests/` holds the unit tests; `tools/contrast-check.js` verifies colour-contrast for the UI palette.

## Supabase setup

1. Create a Supabase project.
2. Open the project's SQL editor and run `supabase/schema.sql`, then `supabase/hardening.sql`.
3. Put ONLY the project URL and the PUBLISHABLE key into `js/config.js`.
4. NEVER put a secret/admin (service role) key, or any `.env` value, into `js/config.js` or anywhere the browser can read it. The publishable key is the only credential that belongs in the front end.

## Tech

Vanilla HTML, CSS, and JavaScript. No framework, no build step.

- Client-side encryption with the Web Crypto API.
- Supabase (Postgres with row-level security) as the store.
- Hosted as a static site, e.g. GitHub Pages.

## License

MIT. See [LICENSE](LICENSE).
