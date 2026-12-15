const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
// Keep older production environments pointing to the canonical HTTPS host.
export const siteOrigin = !configuredOrigin || /^https?:\/\/(?:www\.)?campinglodgelk\.com$/i.test(configuredOrigin)
  ? 'https://www.campinglodgelk.com'
  : configuredOrigin;

export const publicPages = {
  '': ['Camping Gear Rental in Kandy, Sri Lanka', 'Rent tents, camping equipment and ready-made packages from Camping Lodge in Kandy. Choose your dates and check availability for your trip.'],
  rent: ['Tent & Camping Equipment Rental in Kandy', 'Browse camping gear for rent in Kandy, compare daily rates in LKR and check availability for your pickup and return dates.'],
  packages: ['Camping Gear Rental Packages in Kandy', 'Compare camping packages, see the gear included in each bundle and choose rental dates for pickup in Kandy.'],
  guide: ['Guided Treks in Hanthana and Knuckles', 'Compare guided day hikes from Kandy, two Five Peaks trails and a three-day Knuckles camping expedition. Check difficulty, inclusions and what to bring.'],
  contact: ['Contact Camping Lodge in Kandy', 'Ask about gear availability, pickup in Kandy and delivery options for your camping rental.'],
  about: ['About Camping Lodge', 'Learn about Camping Lodge and our camping equipment rental service in Kandy, Sri Lanka.'],
  reviews: ['Customer Reviews', 'Read what campers say about their Camping Lodge rental experience.'],
  privacy: ['Privacy Policy', 'Read how Camping Lodge handles information when you use the website or arrange a rental.'],
  refund: ['Refund Policy', 'Review the rental refund and return policy before booking camping equipment.'],
  buy: ['Camping Gear Sales', 'Find updates on camping equipment sales from Camping Lodge in Kandy.'],
} as const;
