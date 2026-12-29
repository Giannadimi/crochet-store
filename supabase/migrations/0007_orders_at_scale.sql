-- Keep the orders list fast however many orders there are. Run after 0006_staff.sql.
-- Safe to run on a shop with orders in it, and safe to run again.

-- The date promised to the customer, fixed when they pay, so the database can sort by it.
alter table public.orders add column if not exists ship_by timestamptz;

-- Orders paid before this: payment date + the longest lead time among their products.
-- Where a product isn't in the table, ship_by stays empty and the studio works the date out itself.
update public.orders o
set ship_by = o.paid_at + make_interval(days => d.days)
from (
  select x.session_id,
         max(case when p.data #>> '{availability,type}' = 'made-to-order'
                  then (p.data #>> '{availability,maxDays}')::integer
                  else (p.data #>> '{availability,shipsWithinDays}')::integer end) as days
  from public.orders x
  cross join lateral jsonb_array_elements(x.lines) l
  left join public.products p on p.id = l ->> 'productId'
  group by x.session_id
  having count(*) = count(p.id)
) d
where d.session_id = o.session_id and o.ship_by is null and o.paid_at is not null and d.days is not null;

-- The to-do list, most urgent first. Finished orders aren't in this index, so it stays small.
create index if not exists orders_to_do_idx on public.orders (ship_by nulls first, session_id)
  where status = 'paid' and stage in ('received', 'making', 'packing');
-- The other tabs, newest first.
create index if not exists orders_stage_created_idx on public.orders (status, stage, created_at desc);
create index if not exists orders_created_idx on public.orders (created_at desc);

-- Searching part of a name, email or order number.
create extension if not exists pg_trgm with schema extensions;
create index if not exists orders_customer_search_idx on public.orders using gin (customer_name extensions.gin_trgm_ops);
create index if not exists orders_email_search_idx on public.orders using gin (email extensions.gin_trgm_ops);
create index if not exists orders_number_search_idx on public.orders using gin (session_id extensions.gin_trgm_ops);

-- All the numbers on the tabs in one go. The whole ship-by day in Greece still counts as on time.
create or replace function public.order_counts()
returns json
language sql
stable
set search_path = ''
as $$
  select json_build_object(
    'open',     count(*) filter (where status = 'paid'),
    'received', count(*) filter (where status = 'paid' and stage = 'received'),
    'making',   count(*) filter (where status = 'paid' and stage = 'making'),
    'packing',  count(*) filter (where status = 'paid' and stage = 'packing'),
    'unpaid',   count(*) filter (where status = 'pending_payment'),
    'late',     count(*) filter (where status = 'paid'
                  and (ship_by at time zone 'Europe/Athens')::date < (now() at time zone 'Europe/Athens')::date)
  )
  from public.orders
  where (status = 'paid' and stage in ('received', 'making', 'packing')) or status = 'pending_payment';
$$;

-- Server-side only.
revoke execute on function public.order_counts() from public, anon, authenticated;
grant execute on function public.order_counts() to service_role;
