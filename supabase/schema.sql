-- ============================================================
-- TIME CAPSULE: Supabase schema (idempotent)
-- Stores ONLY encrypted letters (iv + ct). Never keys or plaintext.
-- ============================================================

create table if not exists public.capsules (
  id text primary key
    constraint capsules_id_format check (id ~ '^[A-Za-z0-9_-]{16,32}$'),
  unlock_at timestamptz not null,
  iv text not null
    constraint capsules_iv_len check (char_length(iv) between 1 and 64),
  ct text not null
    constraint capsules_ct_len check (char_length(ct) between 1 and 1000000),
  created_at timestamptz not null default now()
);

alter table public.capsules enable row level security;

-- anon and logged-in users get NO table access except INSERT for anon.
revoke all on public.capsules from anon, authenticated;
grant insert on public.capsules to anon;

-- anon may only insert letters that are still locked, at most 50 years out.
drop policy if exists "anon_insert_capsule" on public.capsules;
create policy "anon_insert_capsule"
  on public.capsules
  for insert
  to anon
  with check (unlock_at > now() and unlock_at < now() + interval '50 years');

-- No select/update/delete policy exists, so nobody can read or list the table directly.

-- The ONLY way to read: this function. It runs with the owner's rights
-- (SECURITY DEFINER) so it can see the row, but it hands out iv/ct
-- only once now() >= unlock_at. Before that, iv and ct are NULL.
create or replace function public.get_capsule(p_id text)
  returns table (
    id text,
    unlock_at timestamptz,
    server_now timestamptz,
    released boolean,
    iv text,
    ct text
  )
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select
    c.id,
    c.unlock_at,
    now() as server_now,
    (now() >= c.unlock_at) as released,
    case when now() >= c.unlock_at then c.iv else null end as iv,
    case when now() >= c.unlock_at then c.ct else null end as ct
  from public.capsules c
  where c.id = p_id;
$$;

revoke execute on function public.get_capsule(text) from public, anon, authenticated;
grant execute on function public.get_capsule(text) to anon;

-- Known limits: the sender cannot delete a letter after sealing it;
-- the free tier has no rate limit on inserts.