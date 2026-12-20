import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { settings } from '../../lib/server';
import defaults from '../../lib/defaults.json';
import { activeCatalogue, activeItem, activePackages } from '../../lib/public-rentals';
import { rentalId, rentalPath } from '../../lib/rental-url';
import { publicPages, siteOrigin } from '../../lib/seo';
import Site from './site';
import Trekking from '../../components/Trekking';
import { publicTreks } from '../../lib/trek-store';
import type { Trek } from '../../lib/trek-schema';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug?: string[] }> };
const privatePages = new Set(['login', 'cart', 'checkout', 'account', 'admin']);
const siteSettings = cache(() => settings().catch(() => defaults));

function resolveTrek(slug: string[], treks: Trek[]) {
  if (slug.length === 1) return;
  const trip = treks.find(t => t.slug === slug[1]);
  if (slug.length !== 2 || !trip) notFound();
  return trip;
}

function shareImage(...candidates: (string | undefined)[]) {
  return candidates.find(value => value && /^(?:\/(?![\/\\])|https?:\/\/)/i.test(value)) || '/hero/camp-1.webp';
}

async function resolveRental(slug: string[]) {
  const section = slug[0];
  const id = slug.length === 2 && rentalId(slug[1]);
  if (!id || (section !== 'rent' && section !== 'packages')) notFound();
  const item = section === 'packages'
    ? (await activePackages()).find(bundle => bundle.id === id)
    : await activeItem(id);
  if (!item) notFound();
  const url = rentalPath(item, section);
  if ('/' + slug.join('/') !== url) permanentRedirect(url);
  return {item, url, section};
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug = [] } = await params;
  const site = await siteSettings();
  const path = slug[0] || '';
  if (slug.length === 1 && privatePages.has(path)) {
    return { title: `${path[0].toUpperCase() + path.slice(1)} | ${site.name}`, robots: { index: false } };
  }
  const trip = path === 'guide' ? resolveTrek(slug, (await publicTreks()).trips) : undefined;
  const rental = !trip && slug.length > 1 ? await resolveRental(slug) : null;
  const item = rental?.item;
  if (!item && !Object.hasOwn(publicPages, path)) notFound();
  const [heading, summary] = trip ? [trip.title, trip.summary] : item
    ? [`${item.name} Rental in Kandy`, item.description || `Rent ${item.name} from Camping Lodge in Kandy. Check daily rates and rental dates.`]
    : publicPages[path as keyof typeof publicPages];
  const url = trip ? '/guide/' + trip.slug : rental?.url ?? '/' + path;
  const cover = trip ? trip.images[0] : item && 'images' in item ? item.images?.[0] : item && 'image' in item ? item.image : undefined;
  const title = `${heading} | ${site.name}`;
  const description = !path && site.seo && site.seo !== defaults.seo ? site.seo : summary;
  return {
    title, description, alternates: { canonical: url },
    robots: path === 'buy' && !site.buy_live ? { index: false } : undefined,
    openGraph: { title, description, url, images: [shareImage(cover, site.hero === defaults.hero ? undefined : site.hero)] },
  };
}

export default async function Page({ params }: Props) {
  const { slug = [] } = await params;
  if (slug[0] === 'guide') {
    const site = await siteSettings();
    if (!site.guide) notFound();
    const catalogue = await publicTreks();
    const trip = resolveTrek(slug, catalogue.trips);
    return <Site path={slug.join('/')}>
      <Trekking catalogue={catalogue} trip={trip} phone={site.whatsapp || defaults.whatsapp}/>
    </Site>;
  }
  if (slug.length > 1) {
    const {item, section, url} = await resolveRental(slug);
    const isPackage = section === 'packages';
    const catalog = isPackage ? await activeCatalogue().catch(() => []) : [item];
    const breadcrumbs = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Camping Lodge', item: siteOrigin + '/' },
        { '@type': 'ListItem', position: 2, name: isPackage ? 'Packages' : 'Rent gear', item: siteOrigin + '/' + section },
        { '@type': 'ListItem', position: 3, name: item.name, item: siteOrigin + url },
      ],
    };
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(breadcrumbs).replace(/</g, '\\u003c'),
      }} />
      <Site key={item.id} path={section} initialCatalog={catalog} initialPackages={isPackage ? await activePackages() : []} product={item} />
    </>;
  }
  const path = slug[0] || '';
  if (!Object.hasOwn(publicPages, path) && !privatePages.has(path)) notFound();
  const [catalog, packages] = await Promise.all([
    path === 'rent' || path === 'packages' ? activeCatalogue().catch(() => []) : [],
    path === 'rent' || path === 'packages' ? activePackages().catch(() => []) : [],
  ]);
  const site = path === '' ? await siteSettings() : null;
  const pickupAddress = site?.address?.trim().replace(/(?:^|,\s*)Sri Lanka$/i, '').trim() || '';
  const locality = /(?:^|,\s*)Kandy(?:\s+(\d{5}))?$/i;
  const postalCode = pickupAddress.match(locality)?.[1];
  const streetAddress = pickupAddress.replace(locality, '').trim();
  const business = site && {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': siteOrigin + '/#business',
    name: site.name,
    url: siteOrigin,
    telephone: site.phone,
    image: new URL(shareImage(site.hero === defaults.hero ? undefined : site.hero), siteOrigin).href,
    address: {
      '@type': 'PostalAddress',
      streetAddress: streetAddress || undefined,
      addressLocality: 'Kandy',
      postalCode,
      addressCountry: 'LK',
    },
    hasMap: site.map_url || site.map || undefined,
    sameAs: [site.instagram, site.tiktok, site.facebook]
      .filter((url): url is string => typeof url === 'string' && /^https:\/\//i.test(url) && !url.includes('facebook.com/share/')),
    logo: new URL(site.logo || defaults.logo, siteOrigin).href,
  };
  return <>
    {business && <script type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, '\\u003c') }} />}
    <Site path={path} initialCatalog={catalog} initialPackages={packages} />
  </>;
}
