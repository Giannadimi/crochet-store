-- Jasmine Crochet order storage. Run in the Supabase SQL editor or with `supabase db push`.

create table if not exists public.stripe_events (
  id          text primary key,              -- Stripe event.id → idempotency key
  type        text not null,
  received_at timestamptz not null default now()
);

create table if not exists public.orders (
  session_id            text primary key,     -- Stripe Checkout Session id
  status                text not null default 'pending_payment'
                        check (status in ('pending_payment', 'paid', 'payment_failed')),
  email                 text,
  customer_name         text,
  amount_total_cents    integer not null,
  amount_shipping_cents integer not null default 0,
  currency              text not null,
  shipping_address      jsonb,
  lines                 jsonb not null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists orders_status_created_idx on public.orders (status, created_at desc);

-- Lock both tables down: RLS on with no policies means only the service role
-- (used server-side by the webhook) can access them.
alter table public.stripe_events enable row level security;
alter table public.orders        enable row level security;
