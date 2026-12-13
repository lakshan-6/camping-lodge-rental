begin;

alter table public.orders
  add column if not exists nic text check (nic ~ '^([0-9]{9}[VX]|[0-9]{12})$'),
  add column if not exists email text;

-- Older callers can still send p alone. The new argument lets the checkout API
-- fail before creating an order if the database migration has not been applied.
drop function if exists public.book(jsonb);

create or replace function public.book(p jsonb, p_customer_details jsonb default null)
returns orders language plpgsql set search_path=public as $$
declare result orders;
begin
  if p_customer_details is not null and nullif(p_customer_details->>'nic', '') is null then
    raise exception 'NIC is required for checkout';
  end if;
  perform check_stock(p->'lines', (p->>'pickup')::date, (p->>'return_date')::date);
  insert into orders(user_id, name, phone, nic, email, pickup, return_date, delivery, address, notes, lines, total)
  values ((p->>'user_id')::uuid, p->>'name', p->>'phone', p_customer_details->>'nic',
    nullif(p_customer_details->>'email', ''), (p->>'pickup')::date, (p->>'return_date')::date,
    (p->>'delivery')::boolean, p->>'address', p->>'notes', p->'lines', (p->>'total')::numeric)
  returning * into result;
  return result;
end $$;

revoke execute on function public.book(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.book(jsonb,jsonb) to service_role;

commit;
