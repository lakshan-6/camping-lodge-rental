-- Correct spelling, capitals and stray spaces in gear names.
-- Gear pages are looked up by ID, and an old address redirects permanently to the new one,
-- so links Google has already indexed keep working. Only exact current names are matched
-- (ignoring extra spaces), so a name already corrected in Admin is left as it is.
update public.catalog as c
set name = fix.corrected
from (values
  ('Leach Socks', 'Leech Socks'),
  ('Gas Cannister', 'Gas Canister'),
  ('Power Bank 20000 maH', 'Power Bank 20000 mAh'),
  ('Portable WindProof Mini Stove', 'Portable Windproof Mini Stove'),
  ('DRY Bag 15L', 'Dry Bag 15L'),
  ('DRY Bag 5L', 'Dry Bag 5L'),
  ('Lantern', 'Lantern'),
  ('OZtrail 8-Person Tent', 'OZtrail 8-Person Tent')
) as fix(current_name, corrected)
where regexp_replace(btrim(c.name), '\s+', ' ', 'g') = fix.current_name
  and c.name <> fix.corrected;
