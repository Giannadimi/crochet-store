-- Let the server use the tables. Run after 0004_product_stock.sql.
-- Some Supabase projects don't grant this automatically; running it again is harmless.

grant select, insert, update, delete
  on public.orders, public.stripe_events, public.products
  to service_role;
