import { siteOrigin } from './seo';
import type { Trek } from './trek-schema';

// schema.org JSON-LD builders. Pages pass the result to <JsonLd>.

type Site = Record<string, any>;
type Rental = { id: string; name: string; description?: string | null; price: number | string;
  category?: string; images?: string[] | null; image?: string | null };

export const businessId = siteOrigin + '/#business';

// Seed text that was never replaced. Search engines should not see it as a description.
const placeholders = new Set([
  'Practical rental equipment for your next outdoor adventure.',
  'A convenient gear bundle for your next trip.',
]);

export function ownDescription(text?: string | null) {
  const value = text?.trim();
  return value && !placeholders.has(value) ? value : undefined;
}

const lkr = new Intl.NumberFormat('en-LK', { maximumFractionDigits: 2 });
export const formatLkr = (amount: number | string) => 'Rs. ' + lkr.format(Number(amount || 0));

const week = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// Reads hours such as "Open daily, 6:00 AM – 8:00 PM" or "Daily 06:00–20:00". Only one time
// range every day is understood; other wording returns nothing rather than a guess.
export function dailyHours(text?: string | null) {
  if (!text || !/\b(daily|every\s?day)\b/i.test(text)) return undefined;
  const times = [...text.matchAll(/\b(\d{1,2})(?:[:.](\d{2}))?\s*([ap]\.?m\.?)?(?![\d:])/gi)];
  if (times.length !== 2) return undefined;
  const twelveHour = times.every(time => time[3]);
  // Without AM/PM, accept only clear 24-hour times (closing after midday).
  if (!twelveHour && (times.some(time => time[3]) || Number(times[1][1]) < 13)) return undefined;
  const [opens, closes] = times.map(([, h, m = '00', half]) => {
    const hour = half ? Number(h) % 12 + (/^p/i.test(half) ? 12 : 0) : Number(h);
    return hour < 24 && Number(m) < 60 && (!half || Number(h) <= 12)
      ? `${String(hour).padStart(2, '0')}:${m}` : undefined;
  });
  if (!opens || !closes || opens >= closes) return undefined;
  return { '@type': 'OpeningHoursSpecification', dayOfWeek: week, opens, closes };
}

export function absolute(src?: string | null) {
  if (!src || !/^(?:\/(?![\/\\])|https?:\/\/)/i.test(src)) return undefined;
  return new URL(src, siteOrigin).href;
}

// Sri Lankan numbers are saved as 0XXXXXXXXX or 94XXXXXXXXX. Schema expects +94.
export function internationalPhone(...values: unknown[]) {
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const digits = value.replace(/\D/g, '');
    if (/^0\d{9}$/.test(digits)) return '+94' + digits.slice(1);
    if (/^94\d{9}$/.test(digits)) return '+' + digits;
    if (value.trim().startsWith('+') && /^\d{7,15}$/.test(digits)) return '+' + digits;
  }
}

// A Google Maps embed URL carries the place's coordinates as !2d<longitude>!3d<latitude>.
export function embedCoordinates(embed: unknown) {
  if (typeof embed !== 'string') return undefined;
  const match = /!2d(-?\d{1,3}\.\d+)!3d(-?\d{1,2}\.\d+)/.exec(embed);
  if (!match) return undefined;
  const longitude = Number(match[1]);
  const latitude = Number(match[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return undefined;
  return { '@type': 'GeoCoordinates', latitude: +latitude.toFixed(6), longitude: +longitude.toFixed(6) };
}

function seller(site: Site) {
  return { '@type': 'LocalBusiness', '@id': businessId, name: site.name };
}

export function localBusiness(site: Site, image: string, address: { streetAddress?: string; postalCode?: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': businessId,
    name: site.name,
    url: siteOrigin,
    telephone: internationalPhone(site.phone, site.whatsapp) ?? site.phone,
    email: site.email || undefined,
    image,
    // The default logo.svg only wraps logo.png. Give search engines the raster file.
    logo: absolute(!site.logo || site.logo === '/logo.svg' ? '/logo.png' : site.logo),
    address: {
      '@type': 'PostalAddress',
      streetAddress: address.streetAddress || undefined,
      addressLocality: 'Kandy',
      postalCode: address.postalCode,
      addressCountry: 'LK',
    },
    geo: embedCoordinates(site.map_embed),
    hasMap: site.map_url || site.map || undefined,
    openingHoursSpecification: dailyHours(site.hours),
    // Profile links copied from the apps carry tracking parameters. Name the profile itself.
    sameAs: [site.instagram, site.tiktok, site.facebook]
      .filter((url): url is string => typeof url === 'string' && /^https:\/\//i.test(url) && !url.includes('facebook.com/share/'))
      .map(url => url.split(/[?#]/)[0]),
  };
}

export function rentalProduct(item: Rental, url: string, site: Site, isPackage: boolean, fallback: string) {
  const images = (isPackage ? [item.image] : item.images ?? []).map(absolute).filter(Boolean);
  const price = Number(item.price);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': siteOrigin + url + '#product',
    name: item.name,
    description: ownDescription(item.description) ?? fallback,
    image: images.length ? images : undefined,
    category: isPackage ? 'Camping package' : item.category,
    url: siteOrigin + url,
    offers: {
      '@type': 'Offer',
      url: siteOrigin + url,
      price,
      priceCurrency: 'LKR',
      // A daily rental, not a sale.
      businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price,
        priceCurrency: 'LKR',
        unitCode: 'DAY',
        unitText: 'per day',
        referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'DAY' },
      },
      seller: seller(site),
    },
  };
}

export function breadcrumbs(...trail: [name: string, path: string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], index) => ({
      '@type': 'ListItem', position: index + 1, name, item: siteOrigin + path,
    })),
  };
}

function trekOffer(trip: Trek, url: string) {
  if (trip.usdRates) {
    const { solo, pair, group } = trip.usdRates;
    return {
      '@type': 'AggregateOffer', url, priceCurrency: 'USD', offerCount: 3,
      lowPrice: Math.min(solo, pair, group), highPrice: Math.max(solo, pair, group),
    };
  }
  if (trip.price !== null) return { '@type': 'Offer', url, price: trip.price, priceCurrency: 'LKR' };
}

export function touristTrip(trip: Trek, site: Site) {
  const url = siteOrigin + '/guide/' + trip.slug;
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    '@id': url + '#trip',
    name: trip.title,
    description: trip.about,
    url,
    image: trip.images.map(absolute).filter(Boolean),
    touristType: trip.type,
    itinerary: { '@type': 'Place', name: trip.location, address: { '@type': 'PostalAddress', addressCountry: 'LK' } },
    provider: seller(site),
    offers: trekOffer(trip, url),
  };
}

export function itemList(name: string, entries: [name: string, path: string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: entries.map(([title, path], index) => ({
      '@type': 'ListItem', position: index + 1, name: title, url: siteOrigin + path,
    })),
  };
}

// Tells Google which name to show for the site in search results.
export function website(site: Site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': siteOrigin + '/#website',
    name: site.name,
    url: siteOrigin + '/',
    publisher: { '@id': businessId },
  };
}
