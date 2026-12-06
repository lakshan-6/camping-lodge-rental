update public.catalog
set category = 'Cooking Gear'
where lower(btrim(name)) in ('gas cannister', 'gas canister')
  and lower(btrim(category)) = 'tents';
