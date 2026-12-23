-- Order tracker: private customer link + making/delivery stages. Run after 0001_orders.sql.

alter table public.orders
  add column if not exists tracking_token text,
  add column if not exists stage          text not null default 'received'
    check (stage in ('received', 'making', 'packing', 'shipped', 'delivered')),
  add column if not exists stage_history  jsonb not null default '[]'::jsonb,
  add column if not exists tracking_url   text,
  add column if not exists paid_at        timestamptz;

create unique index if not exists orders_tracking_token_idx on public.orders (tracking_token);
