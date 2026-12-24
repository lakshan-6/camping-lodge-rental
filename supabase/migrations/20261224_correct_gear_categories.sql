-- Give every item one of the official category names. Admin's category field is free text,
-- so items drifted into "Cooking", "hiking", "Hiking" and "Speaker". Running this again
-- changes nothing.

-- Hiking becomes an official category for the trekking gear.
insert into public.categories(name)
select 'Hiking'
where not exists (select 1 from public.categories where lower(btrim(name)) = 'hiking');

-- Fold the one-off names into existing categories.
update public.catalog set category = 'Cooking Gear' where lower(btrim(category)) = 'cooking';
update public.catalog set category = 'Accessories' where lower(btrim(category)) = 'speaker';

-- Use the official spelling, ignoring capitals and spaces ("hiking" becomes "Hiking").
update public.catalog as c
set category = k.name
from public.categories as k
where lower(btrim(c.category)) = lower(btrim(k.name))
  and c.category <> k.name;
