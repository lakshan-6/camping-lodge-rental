-- Show the opening hours from the Google Business Profile: open every day, 6:00 AM to 8:00 PM.
-- Only replaces the original placeholder (or an empty value), so hours set in Admin are kept.
update public.settings
set data = jsonb_set(data, '{hours}', to_jsonb('Open daily, 6:00 AM – 8:00 PM'::text))
where id = 1
  and coalesce(btrim(data->>'hours'), '') in ('', 'Contact us for opening hours');
