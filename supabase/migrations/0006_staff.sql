-- Studio accounts: one row per person who can sign in at /admin. Run after 0005_service_role_grants.sql.

create table if not exists public.staff (
  id                   uuid primary key default gen_random_uuid(),
  email                text not null unique check (email = lower(email)),
  name                 text not null,
  role                 text not null check (role in ('owner', 'manager', 'orders', 'products')),
  password_hash        text not null,            -- scrypt, see src/lib/staff-store.ts
  must_change_password boolean not null default false,
  created_at           timestamptz not null default now()
);

-- RLS on with no policies: only the service role (server-side) can read or write.
alter table public.staff enable row level security;
grant select, insert, update, delete on public.staff to service_role;
