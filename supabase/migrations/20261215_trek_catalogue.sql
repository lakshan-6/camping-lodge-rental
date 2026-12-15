create table if not exists public.trek_catalogue (
  id integer primary key default 1 check (id = 1),
  revision integer not null default 1 check (revision > 0),
  data jsonb not null check (jsonb_typeof(data->'trips') = 'array' and jsonb_typeof(data->'info') = 'array')
);
alter table public.trek_catalogue enable row level security;
revoke all on public.trek_catalogue from public, anon, authenticated;
grant select, insert, update on public.trek_catalogue to service_role;
