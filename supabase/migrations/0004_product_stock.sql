-- Reduce stock when an order is paid. Run after 0003_products.sql.

-- The live count. Null means "not set yet": use the number in data.
alter table public.products add column if not exists stock integer check (stock >= 0);

-- Take p_qty units off a product and return how many there were before.
-- A starting product that was never edited in the studio has no row yet, so one is created
-- from the slug and data passed in. The row lock makes simultaneous orders wait their turn.
create or replace function public.take_stock(p_id text, p_slug text, p_data jsonb, p_qty integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  before_qty integer;
begin
  if p_qty < 1 then
    raise exception 'p_qty must be at least 1';
  end if;

  insert into public.products (id, slug, data) values (p_id, p_slug, p_data)
  on conflict (id) do nothing;

  select coalesce(stock, (data ->> 'stock')::integer, 0) into before_qty
  from public.products where id = p_id for update;

  update public.products
  set stock = greatest(0, before_qty - p_qty), updated_at = now()
  where id = p_id;

  return before_qty;
end;
$$;

-- Server-side only.
revoke execute on function public.take_stock(text, text, jsonb, integer) from public, anon, authenticated;
grant execute on function public.take_stock(text, text, jsonb, integer) to service_role;
