-- Limits wrong passwords in the studio. Run after 0007_orders_at_scale.sql. Safe to run again.

create table if not exists public.login_attempts (
  key        text primary key,              -- a keyed hash, so no email or IP address is stored
  attempts   integer not null,
  expires_at timestamptz not null
);

create index if not exists login_attempts_expires_idx on public.login_attempts (expires_at);

-- RLS on with no policies: only the service role (server-side) can read or write.
alter table public.login_attempts enable row level security;
grant select, insert, update, delete on public.login_attempts to service_role;

-- Counts one more try and returns the total. Counting starts again p_seconds after the first try.
create or replace function public.count_login_attempt(p_key text, p_seconds integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  total integer;
begin
  delete from public.login_attempts where expires_at < now() and key <> p_key;

  insert into public.login_attempts as a (key, attempts, expires_at)
  values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    attempts   = case when a.expires_at < now() then 1 else a.attempts + 1 end,
    expires_at = case when a.expires_at < now() then excluded.expires_at else a.expires_at end
  returning attempts into total;

  return total;
end;
$$;

-- Server-side only.
revoke execute on function public.count_login_attempt(text, integer) from public, anon, authenticated;
grant execute on function public.count_login_attempt(text, integer) to service_role;
