-- New pending requests hold gear for 30 minutes. Existing orders retain their prior reservation.
alter table public.orders add column if not exists hold_until timestamptz;
alter table public.orders alter column hold_until set default (now() + interval '30 minutes');

create or replace function public.rental_availability(p_pickup date, p_return date, p_exclude uuid default null)
returns table(item_id uuid, available int) language sql stable set search_path=public as $$
  with reservations as (
    select (line->>'item_id')::uuid id, (line->>'quantity')::int qty,
           greatest(o.pickup,p_pickup) starts, least(o.return_date,p_return) ends
    from orders o cross join lateral jsonb_array_elements(o.lines) line
    where o.pickup < p_return and o.return_date > p_pickup and o.id is distinct from p_exclude
      and (o.status in ('Confirmed','Picked up') or
           (o.status='Pending' and (o.hold_until is null or o.hold_until > now())))
  ), events as (
    select id, starts as event_date, qty as delta from reservations
    union all select id, ends, -qty from reservations
  ), usage as (
    select id, sum(sum(delta)) over (partition by id order by event_date) as reserved
    from events group by id,event_date
  )
  select c.id, greatest(0,c.stock-coalesce(max(u.reserved),0))::int
  from catalog c left join usage u on u.id=c.id where c.active group by c.id,c.stock;
$$;

create or replace function public.check_stock(p_lines jsonb,p_pickup date,p_return date,p_exclude uuid default null)
returns void language plpgsql set search_path=public as $$
begin
  perform pg_advisory_xact_lock(731921);
  if jsonb_array_length(p_lines)=0 or exists (
    select 1 from (
      select (l->>'item_id')::uuid id, sum((l->>'quantity')::int) qty
      from jsonb_array_elements(p_lines) l group by 1
    ) requested left join rental_availability(p_pickup,p_return,p_exclude) a on a.item_id=requested.id
    where a.item_id is null or requested.qty<1 or requested.qty>a.available
  ) then raise exception 'Insufficient stock for selected dates'; end if;
end $$;

revoke execute on function public.rental_availability(date,date,uuid) from public,anon,authenticated;
grant execute on function public.rental_availability(date,date,uuid) to service_role;
