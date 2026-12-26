-- Products managed from the studio (/admin/products). Run after 0002_order_tracking.sql.

create table if not exists public.products (
  id         text primary key,
  slug       text not null unique,
  data       jsonb not null,                  -- the Product type in src/lib/products.ts
  hidden     boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS on with no policies: only the service role (server-side) can read or write.
alter table public.products enable row level security;

-- Product photos. Public so customers can see them; only the service role can upload.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;
