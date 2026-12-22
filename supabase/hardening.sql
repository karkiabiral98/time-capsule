-- Time Capsule hardening (idempotent). Run in Supabase SQL Editor.

-- 1. Shape checks: only base64url-looking iv/ct can be stored.
alter table public.capsules drop constraint if exists capsules_iv_shape;
alter table public.capsules add constraint capsules_iv_shape check (iv ~ '^[A-Za-z0-9_-]{16}$');
alter table public.capsules drop constraint if exists capsules_ct_shape;
alter table public.capsules add constraint capsules_ct_shape check (ct ~ '^[A-Za-z0-9_-]{22,}$');

-- 2. Insert log used for rate limiting. Not reachable from the public API.
create table if not exists public.insert_log (
  id bigint generated always as identity primary key,
  ip text not null,
  logged_at timestamptz not null default now()
);
create index if not exists insert_log_ip_time_idx on public.insert_log (ip, logged_at);
create index if not exists insert_log_time_idx on public.insert_log (logged_at);
alter table public.insert_log enable row level security;
revoke all on public.insert_log from anon, authenticated;

-- 3. Guard trigger: capacity + global + per-IP rate limit.
create or replace function public.capsules_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  hdrs json;
  v_ip text;
  v_ip_recent int;
  v_all_recent int;
begin
  if pg_total_relation_size('public.capsules') > 350 * 1024 * 1024 then
    raise exception 'The post office is full right now. Please try again later.';
  end if;

  begin
    hdrs := current_setting('request.headers', true)::json;
  exception when others then
    hdrs := null;
  end;

  v_ip := nullif(btrim(split_part(coalesce(hdrs ->> 'x-forwarded-for', ''), ',', 1)), '');
  v_ip := coalesce(v_ip, nullif(btrim(coalesce(hdrs ->> 'x-real-ip', '')), ''), 'unknown');

  delete from public.insert_log where logged_at < now() - interval '1 day';

  select count(*) into v_all_recent from public.insert_log where logged_at > now() - interval '1 hour';
  if v_all_recent >= 300 then
    raise exception 'Too many letters are being sent right now. Please try again in a little while.';
  end if;

  if v_ip <> 'unknown' then
    select count(*) into v_ip_recent from public.insert_log where ip = v_ip and logged_at > now() - interval '1 hour';
    if v_ip_recent >= 30 then
      raise exception 'You have sent many letters from this network. Please try again in an hour.';
    end if;
  end if;

  insert into public.insert_log (ip) values (v_ip);
  return new;
end;
$$;

drop trigger if exists capsules_guard_trg on public.capsules;
create trigger capsules_guard_trg
  before insert on public.capsules
  for each row execute function public.capsules_guard();
