# SUPABASE-SETUP.md — Steps to set up the Supabase backend

## 1. Open the SQL Editor
- Go to your Supabase project dashboard → **SQL Editor**.
- Click **New Query**.

## 2. Paste and run the schema
- Paste the contents of `supabase/schema.sql` into the editor.
- Click **Run** (execute all statements).

This creates:
- `public.capsules` table with RLS enabled
- `public.get_capsule()` function that releases data only after the unlock date

## 3. Set up the URL and publishable key
- In your project, open `js/config.js`.
- Replace `PASTE_PROJECT_URL_HERE` with your Supabase project URL, e.g.:
  `https://abcdefg1234567890.supabase.co`
- Replace `PASTE_PUBLISHABLE_KEY_HERE` with your **public** anon key (not service_role).
- The publishable key is available in the Supabase dashboard → **Settings** → **API**.

> **Only the publishable key belongs here.** Never put a `service_role` key in `config.js` or any browser-visible file.

## 4. Test in the SQL editor that `get_capsule` works correctly
In the SQL Editor, run these queries to verify the function:

### Before unlock date — should return null ct:
```sql
SELECT * FROM public.get_capsule('nonexistent-id');
-- Expected: zero rows (no output)

-- Insert a capsule with a future unlock date:
INSERT INTO public.capsules (id, unlock_at, iv, ct)
VALUES ('test-1234-5678-abcdef', '2030-01-01T00:00:00Z', 'iv-base64-string', 'ct-base64-string');

SELECT * FROM public.get_capsule('test-1234-5678-abcdef');
-- Expected: ONE row with released = false and iv/ct are NULL
-- (the server hides the ciphertext until the unlock date passes)
```

### After unlock date — should return the ct:
```sql
-- Wait until now() >= unlock_at, or set unlock_at to a past date:
INSERT INTO public.capsules (id, unlock_at, iv, ct)
VALUES ('test-1234-5678-abcdef', now() - interval '1 hour', 'iv-base64-string', 'ct-base64-string');

SELECT * FROM public.get_capsule('test-1234-5678-abcdef');
-- Expected: iv and ct are returned, released = true
```

### Unknown ID returns zero rows:
```sql
SELECT * FROM public.get_capsule('non-existent-id');
-- Expected: no rows returned (the function returns an empty result set)
```

## 5. Known limits (cannot be lifted on free tier)
- **No delete by sender**: Once a letter is stored, only the unlock date governs when it becomes available. This is by design.
- **No rate limit on free tier**: Bulk insert is technically allowed; the 50-year CHECK constraint is the only guard.

## 6. Using the ServerStore in your code
- `lib/store.js` is loaded in the browser as `window.TCStore`; call `TCStore.ServerStore(window.TC_CONFIG)` to get an instance.
- Call `store.put(id, unlockAt, iv, ct)` to save an encrypted letter (only `id`, `unlock_at`, `iv`, `ct` are sent — never the key or plaintext).
- Call `store.get(id)` to retrieve it; it returns `null` for an unknown id, or `{id, unlockAt, serverNow, released, iv, ct}` — with `iv`/`ct` filled in only after the unlock date.
- `store.remove(id)` and `store.list()` throw `Error("Not supported on the server.")` by design.
- Note: this run did NOT wire the UI to ServerStore yet (no UI changes). The page still uses LocalStore. Connecting the Write/Open views to ServerStore + crypto is the next task.