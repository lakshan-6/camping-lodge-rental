-- Descriptions and specs for the gear and packages that still show the sample text or nothing.
-- Written from each item's name, category, price and product photo, and from details the owner
-- confirmed: the lantern burns kerosene, the sleeping bag suits cold hill-country nights, the large
-- stove is a one-burner Campmaster, and Himalaya Gaz canisters are sold rather than rented.
-- Rows are matched by ID, and only a field that is still empty or on the sample text is
-- filled, so anything already written in Admin is kept. Running this again changes nothing.

update public.catalog as c
set description = case when btrim(coalesce(c.description, '')) in ('', E'Practical rental equipment for your next outdoor adventure.')
                       then t.description else c.description end,
    specs = case when btrim(coalesce(c.specs, '')) in ('', E'Confirm specifications and included accessories before pickup.')
                 then t.specs else c.specs end
from (values
  -- Cookware Set
  ('fe349873-602f-506e-a45c-3653bc9923d4'::uuid,
   E'A compact camp cooking set of nesting pots and a frying pan with a folding handle, for cooking proper meals outdoors. It packs down small and pairs with any of our gas stoves.',
   E'Product Type: Camp Cookware Set\nIncludes: Nesting Pots & Frying Pan\nRecommended For: Campers Cooking Their Own Meals\nSuitable For: Camping Trips & Treks\nRental Type: Daily Rental'),
  -- Power Bank 20000 maH
  ('3b48480f-6a2d-5846-8093-aac9355f47d0'::uuid,
   E'A 20000 mAh power bank to keep your phone and other USB devices charged away from the plug. Handy for multi-day treks and campsites without electricity.',
   E'Capacity: 20000 mAh\nProduct Type: Power Bank\nRecommended For: Multi-day Trips\nSuitable For: Camping & Trekking Without Power\nRental Type: Daily Rental'),
  -- Portable WindProof Mini Stove
  ('089ea765-6fc7-5579-862e-73fc9b46215c'::uuid,
   E'A compact gas stove with a petal-style wind shield that helps keep the flame steady in breezy weather. Small enough for treks, and a good match for our cookware set.',
   E'Product Type: Portable Gas Stove\nFeature: Built-in Wind Shield\nRecommended For: Trekkers & Small Groups\nSuitable For: Camp Cooking\nRental Type: Daily Rental'),
  -- Headlamp
  ('f1c8d955-4a2c-5c87-9ef9-b221e44bb8e6'::uuid,
   E'A head torch with an adjustable strap, so you can pitch the tent, cook and walk after dark with both hands free. An essential for every camper and for early-morning hikes.',
   E'Product Type: Head Torch\nRecommended For: Every Camper\nSuitable For: Night Camping & Early Hikes\nRental Type: Daily Rental'),
  -- Inflatable Mat
  ('91fd6fbf-273c-5def-bf79-8bff68b3208a'::uuid,
   E'An inflatable air mattress with a soft flocked top that lifts you off the hard ground for a better night\'s sleep. A comfortable upgrade for family trips and longer stays.',
   E'Product Type: Inflatable Air Mattress\nRecommended For: Comfortable Sleep at Camp\nSuitable For: Camping & Outdoor Stays\nRental Type: Daily Rental'),
  -- Camping Table
  ('ef76df37-4e73-5c74-9537-d864d09892f2'::uuid,
   E'A lightweight foldable camping table that packs down for travel and gives you a sturdy surface for cooking, meals and games at the campsite.',
   E'Product Type: Foldable Camping Table\nRecommended For: Families & Groups\nSuitable For: Campsite Cooking & Meals\nRental Type: Daily Rental'),
  -- ANKO 2-Person Tent
  ('6fbfc15c-a060-591d-bfc0-86e47d3d405c'::uuid,
   E'A compact ANKO dome tent for two, supplied with a fly sheet and ground sheet. A good fit for couples, solo campers and trekkers who want a simple shelter.',
   E'Brand: ANKO\nCapacity: 2 Persons\nProduct Type: Dome Tent\nIncludes: Fly Sheet & Ground Sheet\nRecommended For: Couples & Solo Campers\nSuitable For: Camping Trips & Treks\nRental Type: Daily Rental'),
  -- Hammock
  ('762051de-b879-5b07-bc7d-b401c40de248'::uuid,
   E'A colourful outdoor hammock for relaxing between the trees at camp. Easy to carry, and a favourite for lazy afternoons at the campsite.',
   E'Product Type: Outdoor Hammock\nRecommended For: Relaxing at Camp\nSuitable For: Campsites & Picnics\nRental Type: Daily Rental'),
  -- Folding Chair
  ('094a3862-ed7d-50dc-a974-8711840ed09f'::uuid,
   E'A portable folding chair with armrests for comfortable seating around the campfire. It folds down for easy carrying.',
   E'Product Type: Folding Camp Chair\nRecommended For: Families & Groups\nSuitable For: Campsites, Picnics & Beach Trips\nRental Type: Daily Rental'),
  -- Lantern
  ('8449affc-eb65-5353-8d4b-ebafdfc1fe88'::uuid,
   E'A vintage kerosene hurricane lantern that gives your campsite a warm, classic glow. It burns a real flame, so use it outdoors only and never inside a tent.',
   E'Product Type: Kerosene Hurricane Lantern\nFuel: Kerosene\nSafety: Outdoor Use Only, Never Inside a Tent\nRecommended For: Evenings at Camp\nSuitable For: Campsite Lighting\nRental Type: Daily Rental'),
  -- Trekking Poles
  ('4950dd21-3353-5fdb-b115-027fc03e87a6'::uuid,
   E'A pair of trekking poles that take strain off your knees and add balance on steep climbs, descents and slippery trails, such as those in the Knuckles range.',
   E'Product Type: Trekking Poles\nQuantity: 1 Pair\nRecommended For: Hikers & Trekkers\nSuitable For: Steep & Uneven Trails\nRental Type: Daily Rental'),
  -- 4-Person Wild Country Tent
  ('1dbde332-9d9e-5461-9a29-ccd3d6ca2863'::uuid,
   E'A Wild Country dome tent with room for four, supplied with a fly sheet and ground sheet. A practical choice for small families and groups of friends.',
   E'Brand: Wild Country\nCapacity: 4 Persons\nProduct Type: Dome Tent\nIncludes: Fly Sheet & Ground Sheet\nRecommended For: Small Families & Groups\nSuitable For: Camping Trips & Nature Getaways\nRental Type: Daily Rental'),
  -- Sleeping Bag
  ('61dba2cd-5494-5b16-b6af-b94b0e8919e6'::uuid,
   E'A rectangular, envelope-style sleeping bag that is warm enough for cold nights in places like Horton Plains. Add an inflatable mat to sleep off the hard ground.',
   E'Product Type: Envelope Sleeping Bag\nRecommended For: Every Camper\nSuitable For: Cold Hill-Country Nights & Camping Trips\nRental Type: Daily Rental'),
  -- Cooler Box 15L
  ('b62b4b9f-d803-52da-aa57-7c8b2d6f2b5d'::uuid,
   E'A 15-litre cooler box for keeping drinks and food cold with ice on day trips and short camping stays. Compact enough for most car boots.',
   E'Capacity: 15 Litres\nProduct Type: Cooler Box\nRecommended For: Couples & Small Groups\nSuitable For: Picnics & Short Camping Trips\nRental Type: Daily Rental'),
  -- JBL Charge 3
  ('6198f592-f003-47e4-8461-673949a33833'::uuid,
   E'A JBL Charge 3 portable Bluetooth speaker for music around the campfire. Connect your phone and bring your playlist to the campsite.',
   E'Brand: JBL\nModel: Charge 3\nProduct Type: Portable Bluetooth Speaker\nRecommended For: Groups & Gatherings\nSuitable For: Campsites & Outdoor Parties\nRental Type: Daily Rental'),
  -- ANKO Cooling Box 24L
  ('db542c7b-3273-40c3-9bf5-de152498e391'::uuid,
   E'A larger 24-litre ANKO cooler box with room for drinks and food for the whole group. Pack it with ice for family trips and longer stays.',
   E'Brand: ANKO\nCapacity: 24 Litres\nProduct Type: Cooler Box\nRecommended For: Families & Groups\nSuitable For: Family Trips & Longer Stays\nRental Type: Daily Rental'),
  -- Leach Socks
  ('e3d70d68-11e1-451e-80f9-959e5d5e6880'::uuid,
   E'Knee-high leech socks worn over your normal socks to help keep leeches off on wet forest trails. A must for rainy-season treks in places like the Knuckles range.',
   E'Product Type: Leech Socks\nQuantity: 1 Pair\nRecommended For: Trekkers & Hikers\nSuitable For: Wet Forest Trails\nRental Type: Daily Rental'),
  -- E Lighter
  ('c0fb5d2e-be3c-433c-8255-8c87143953f8'::uuid,
   E'A rechargeable electric lighter with a long, flexible neck that keeps your hand away from the flame when lighting gas stoves, BBQ grills and campfires. No fuel or matches to carry.',
   E'Product Type: Rechargeable Electric Lighter\nRecommended For: Camp Cooking & BBQs\nSuitable For: Lighting Stoves, Grills & Campfires\nRental Type: Daily Rental'),
  -- BBQ Grill Small
  ('9bc728b7-53cd-4d09-94ae-4725dbe82fc6'::uuid,
   E'A small, portable BBQ grill for barbecues at the campsite or on a picnic. Easy to carry in the car for family and group trips.',
   E'Product Type: Portable BBQ Grill\nSize: Small\nRecommended For: Families & Groups\nSuitable For: Campsite BBQs & Picnics\nRental Type: Daily Rental'),
  -- Water Bag 3L
  ('8276846d-5f0e-4cde-8e69-1e3ebdc2aae6'::uuid,
   E'A 3-litre hydration backpack with a drinking tube, so you can sip water on the move without stopping to open a bottle. Ideal for long hikes and treks in the heat.',
   E'Capacity: 3 Litres\nProduct Type: Hydration Backpack\nRecommended For: Hikers & Trekkers\nSuitable For: Long Hikes & Day Treks\nRental Type: Daily Rental'),
  -- Compass
  ('42e20547-60d3-465f-a1d8-8b6eaa748b9f'::uuid,
   E'A sighting compass with a mirror and lanyard for finding your way on trails and in the hills. A good backup when your phone has no signal.',
   E'Product Type: Sighting Compass\nRecommended For: Hikers & Trekkers\nSuitable For: Navigation on Trails\nRental Type: Daily Rental'),
  -- DRY Bag 15L
  ('9d23157a-4787-4b8c-adaa-0372a587cb29'::uuid,
   E'A 15-litre roll-top dry bag that keeps clothes, phones and other essentials dry in the rain and on river or boat trips. Roll the top down and clip it shut to seal.',
   E'Capacity: 15 Litres\nProduct Type: Roll-top Dry Bag\nRecommended For: Trekkers & Water Trips\nSuitable For: Rainy Treks, Rivers & Boat Rides\nRental Type: Daily Rental'),
  -- DRY Bag 5L
  ('a7ea3a0c-cd96-4bdb-b072-85442d7678ef'::uuid,
   E'A small 5-litre roll-top dry bag for keeping your phone, wallet and keys dry in the rain or near water. Light enough to carry on any trek.',
   E'Capacity: 5 Litres\nProduct Type: Roll-top Dry Bag\nRecommended For: Phones, Wallets & Small Essentials\nSuitable For: Rainy Treks & Water Trips\nRental Type: Daily Rental'),
  -- Gas Stove Large
  ('b1addf87-f06c-4b31-a623-e5969d9e5dab'::uuid,
   E'A full-size, single-burner portable gas stove from Campmaster for cooking meals for the whole group at camp. Set it up on a camping table or flat ground.',
   E'Brand: Campmaster\nProduct Type: Portable Gas Stove\nBurners: 1\nRecommended For: Families & Groups\nSuitable For: Camp Cooking\nRental Type: Daily Rental'),
  -- Gas Cannister
  ('9887e047-79aa-4eba-96b5-a802414d66e3'::uuid,
   E'A Himalaya Gaz gas canister to fuel portable camping stoves. Gas canisters are sold, not rented, so add one with your stove and you are ready to cook when you arrive.',
   E'Brand: Himalaya Gaz\nProduct Type: Gas Canister\nRecommended For: Camp Cooking\nSuitable For: Portable Gas Stoves\nPurchase Type: Sold, Not Rented')
) as t(id, description, specs)
where c.id = t.id
  and (btrim(coalesce(c.description, '')) in ('', E'Practical rental equipment for your next outdoor adventure.')
       or btrim(coalesce(c.specs, '')) in ('', E'Confirm specifications and included accessories before pickup.'));

update public.packages as p
set description = t.description
from (values
  -- Family Package
  ('c7341c3a-bea6-5406-9333-57c02f016896'::uuid,
   E'A ready-made camping kit for a family of four: a 6-person Adventure Ridge tent, four sleeping bags, four folding chairs, a cookware set, two headlamps and a 20000 mAh power bank, all in one booking.'),
  -- Adventure Trek Package
  ('ba809780-9bb7-5645-8c88-156b543395a1'::uuid,
   E'A compact setup for trekkers who want to camp out on the trail: an ANKO 2-person dome tent, a mini gas stove with a gas canister, a cookware set and a headlamp. Add sleeping bags or trekking poles if you need them.'),
  -- Couple Package
  ('a7100ac0-e21d-529b-a396-e580d923d515'::uuid,
   E'A complete camping setup for two: an ANKO 2-person dome tent, two sleeping bags, two folding chairs, a camping table, a mini gas stove with a gas canister, a cookware set and a headlamp. Just add food and pick your spot.')
) as t(id, description)
where p.id = t.id
  and btrim(coalesce(p.description, '')) in ('', E'A convenient gear bundle for your next trip.');
