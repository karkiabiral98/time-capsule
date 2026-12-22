# Time Capsule — standing rules for AI sessions

These rules apply to every AI session in this repo. Follow them exactly.

## Git
- Never `git commit` or `git push`. Print the exact `git add` / `git commit` commands at the end of a task so the user can commit.

## Secrets
- Never read, print, or copy API keys, `.env` files, or any secret.
- Only the Supabase PUBLISHABLE key may appear in `js/config.js`. A `service_role` key or any secret must never be committed or placed where the browser can read it.

## Security
- The CSP is `script-src 'self'`: no inline `<script>` and no `on...=` handlers. All event handling is delegated.
- Do not weaken the CSP, RLS policies, or any auth check to make something work. Report a problem instead.

## How to work
- Read files in ranges of at most 80 lines. Grep first; never read whole large files.
- Never loosen or delete tests. Every bug fix gets a test that fails before and passes after.
- Report RAW command output. Never claim "fixed", "verified", "secure", or "tests pass" without the actual output.
- Anything needing a real browser or phone goes under a MANUAL checklist for the user. Do not claim browser verification.

## Boundaries
- Do not touch `backup/` or `.claude/`.
- The canonical date value is `YYYY-MM-DD`.
- `lib/send.js` is the single place that validates the delivery date.

## Definition of done
- Run the syntax check and the tests, show the output, tick the task, add 3 lines to `PROGRESS.md`, then stop.
