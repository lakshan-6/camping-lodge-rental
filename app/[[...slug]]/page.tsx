import { InfoPages } from '../../components/InfoPages';
import { InformationSchema } from '../../components/InformationSchema';
import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { settings } from '../../lib/server';
import defaults from '../../lib/defaults.json';
import { activeGuides, catalogueCategories, activeCatalogue, activeItem, activePackages } from '../../lib/public-rentals';
import { rentalId, rentalPath } from '../../lib/rental-url';
import { publicPages, siteOrigin } from '../../lib/seo';
import Site from './site';
import Trekking from '../../components/Trekking';
import { publicTreks } from '../../lib/trek-store';
import type { Trek } from '../../lib/trek-schema';
import { trekDescription, trekSearchTitle } from '../../lib/trek-copy';
import { categoryDescription, categoryListName, categorySlug, categoryTitle, gearCategories } from '../../lib/gear-categories';
import { JsonLd } from '../../components/JsonLd';
import {
  breadcrumbs, formatLkr, itemList, localBusiness, ownDescription, rentalProduct, touristTrip, website,
} from '../../lib/structured-data';

export const dynamic = 'force-dynamic';
type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const privatePages = new Set(['login', 'cart', 'checkout', 'account', 'admin']);
const siteSettings = cache(() => settings().catch(() => defaults));

function resolveTrek(slug: string[], treks: Trek[]) {
  if (slug.length === 1) return;
  const trip = treks.find(t => t.slug === slug[1]);
  // Prefer a republished original and never send visitors to an inactive trek.
  if (!trip && slug.length === 2 && slug[1] === 'untamed-expedition') {
    if (treks.some(t => t.slug === 'duwili-falls-expedition')) {
      permanentRedirect('/guide/duwili-falls-expedition');
    }
    permanentRedirect('/guide');
  }
  if (slug.length !== 2 || !trip) notFound();
  return trip;
}

function shareImage(...candidates: (string | undefined)[]) {
  return candidates.find(value => value && /^(?:\/(?![\/\\])|https?:\/\/)/i.test(value)) || '/hero/camp-1.webp';
}

type CatalogItem = Awaited<ReturnType<typeof activeCatalogue>>[number];

// /rent/tents and other category pages. Item URLs end in "--" and an id instead.
const isCategoryPage = (slug: string[]) => slug[0] === 'rent' && slug.length === 2 && !rentalId(slug[1]);

// Only categories with gear in them have a page. "Sleeping Bags" or "cooking" redirect to the page's URL.
function resolveCategory(segment: string, catalog: CatalogItem[]) {
  let typed = segment;
  try { typed = decodeURIComponent(segment); } catch { /* A malformed escape is matched as written. */ }
  const category = gearCategories<CatalogItem>(catalog).find(group => group.slug === categorySlug(typed));
  if (!category) notFound();
  if (segment !== category.slug) permanentRedirect(category.url);
  return category;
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

type Gear = { id: string; name: string };
type RentalItem = { name: string; price: number | string; description?: string | null; items?: unknown };

// A unique description for each rental page when the owner has not written one.
function rentalSummary(item: RentalItem, isPackage: boolean, catalog: Gear[], business: string) {
  const own = ownDescription(item.description);
  if (own) return own;
  const rate = `${formatLkr(item.price)} per day`;
  if (!isPackage) {
    return `Rent the ${item.name} in Kandy for ${rate}. Choose pickup and return dates and request it on WhatsApp from ${business}.`;
  }
  const lines = Array.isArray(item.items) ? item.items as {item_id: string; quantity: number}[] : [];
  const contents = lines.map(line => {
    const gear = catalog.find(entry => entry.id === line.item_id);
    return gear && `${line.quantity} × ${gear.name}`;
  }).filter(Boolean);
  const includes = contents.length ? ` Includes ${contents.slice(0, 4).join(', ')}${contents.length > 4 ? ' and more' : ''}.` : '';
  return `Rent the ${item.name} camping package in Kandy for ${rate}.${includes} Request it on WhatsApp.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug = [] } = await params;
  const path = slug[0] || '';
  const [site, catalogue] = await Promise.all([
    siteSettings(), path === 'guide' ? publicTreks() : undefined,
  ]);
  if (slug.length === 1 && privatePages.has(path)) {
    return { title: `${path[0].toUpperCase() + path.slice(1)} | ${site.name}`, robots: { index: false } };
  }
  const trip = catalogue ? resolveTrek(slug, catalogue.trips) : undefined;
  const category = isCategoryPage(slug) ? resolveCategory(slug[1], await activeCatalogue()) : undefined;
  const rental = !trip && !category && slug.length > 1 ? await resolveRental(slug) : null;
  const item = rental?.item;
  if (!item && !category && !Object.hasOwn(publicPages, path)) notFound();
  const isPackage = rental?.section === 'packages';
  const catalog = isPackage ? await activeCatalogue().catch(() => []) : [];
  const [heading, summary] = trip ? [trip.title, trip.summary]
    : category ? [categoryTitle(category.name), categoryDescription(category.name, category.items)]
    : item ? [`${item.name} Rental in Kandy`, rentalSummary(item, isPackage, catalog, site.name)]
    : publicPages[path as keyof typeof publicPages];
  const url = trip ? '/guide/' + trip.slug : category?.url ?? rental?.url ?? '/' + path;
  const cover = trip ? trip.images[0]
    : category ? category.items.find(gear => gear.images?.[0])?.images?.[0]
    : item && 'images' in item ? item.images?.[0] : item && 'image' in item ? item.image : undefined;
  // Trek titles name the trip type and Kandy; Google shows the site name from the WebSite schema.
  const title = trip ? trekSearchTitle(trip) : `${heading} | ${site.name}`;
  const description = trip ? trekDescription(trip) : !path && site.seo && site.seo !== defaults.seo ? site.seo : summary;
  return {
    title, description, alternates: { canonical: url },
    robots: path === 'buy' && !site.buy_live ? { index: false } : undefined,
    openGraph: {
      type: 'website', siteName: site.name, locale: 'en_LK', title, description, url,
      images: [shareImage(cover, site.hero === defaults.hero ? undefined : site.hero)],
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug = [] } = await params;
  if (slug[0] === 'guide') {
    const [site, catalogue, guides] = await Promise.all([
      siteSettings(), publicTreks(), slug.length === 1 ? activeGuides().catch(() => undefined) : [],
    ]);
    if (!site.guide) notFound();
    const trip = resolveTrek(slug, catalogue.trips);
    return <>
      {trip ? <>
        <JsonLd data={touristTrip(trip, site)} />
        <JsonLd data={breadcrumbs([site.name, '/'], ['Guided treks', '/guide'], [trip.title, '/guide/' + trip.slug])} />
      </> : <JsonLd data={itemList('Guided treks from Kandy', catalogue.trips.map(t => [t.title, '/guide/' + t.slug]))} />}
      <Site path={slug.join('/')} initialSettings={site} initialGuides={guides}>
        <Trekking catalogue={catalogue} trip={trip} phone={site.whatsapp || defaults.whatsapp}/>
      </Site>
    </>;
  }
  if (isCategoryPage(slug)) {
    const [site, catalog, packages, categories] = await Promise.all([
      siteSettings(), activeCatalogue(), activePackages().catch(() => null),
      catalogueCategories().catch(() => undefined),
    ]);
    const category = resolveCategory(slug[1], catalog);
    return <>
      <JsonLd data={itemList(categoryListName(category.name), category.items.map(item => [item.name, rentalPath(item)]))} />
      <JsonLd data={breadcrumbs([site.name, '/'], ['Rent gear', '/rent'], [category.name, category.url])} />
      <Site path="rent" initialSettings={site} initialCatalog={catalog} initialPackages={packages ?? []} initialCategories={packages && site !== defaults ? categories : undefined} initialCategory={category.slug} />
    </>;
  }
  if (slug.length > 1) {
    const {item, section, url} = await resolveRental(slug);
    const isPackage = section === 'packages';
    const [site, catalog] = await Promise.all([
      siteSettings(),
      isPackage ? activeCatalogue().catch(() => []) : [item],
    ]);
    const summary = rentalSummary(item, isPackage, catalog, site.name);
    const category = !isPackage && 'category' in item ? gearCategories([item])[0] : undefined;
    return <>
      <JsonLd data={rentalProduct(item, url, site, isPackage, summary)} />
      <JsonLd data={breadcrumbs([site.name, '/'], [isPackage ? 'Packages' : 'Rent gear', '/' + section],
        ...(category ? [[category.name, category.url] as [string, string]] : []), [item.name, url])} />
      <Site key={item.id} path={section} initialSettings={site} initialCatalog={catalog} initialPackages={isPackage ? await activePackages() : []} product={item} />
    </>;
  }
  const path = slug[0] || '';
  if (!Object.hasOwn(publicPages, path) && !privatePages.has(path)) notFound();
  // Render gear and packages into the HTML so crawlers that skip JavaScript can read them.
  const listsGear = path === '' || path === 'rent' || path === 'packages';
  const [gear, bundles, siteData, categories] = await Promise.all([
    listsGear ? activeCatalogue().catch(() => null) : [],
    listsGear ? activePackages().catch(() => null) : [],
    siteSettings(),
    listsGear ? catalogueCategories().catch(() => undefined) : undefined,
  ]);
  const catalog = gear ?? [];
  const packages = bundles ?? [];
  // Older links filtered the shop with ?category=; the category now has its own page.
  const wanted = path === 'rent' ? (await searchParams).category : undefined;
  const moved = typeof wanted === 'string' && gearCategories<CatalogItem>(catalog).find(group => group.slug === categorySlug(wanted));
  if (moved) permanentRedirect(moved.url);
  const site = path === '' ? siteData : null;
  const pickupAddress = site?.address?.trim().replace(/(?:^|,\s*)Sri Lanka$/i, '').trim() || '';
  const locality = /(?:^|,\s*)Kandy(?:\s+(\d{5}))?$/i;
  const postalCode = pickupAddress.match(locality)?.[1];
  const streetAddress = pickupAddress.replace(locality, '').trim();
  const business = site && localBusiness(
    site,
    new URL(shareImage(site.hero === defaults.hero ? undefined : site.hero), siteOrigin).href,
    {streetAddress, postalCode},
  );
  const list = path === 'rent' ? catalog : path === 'packages' ? packages : [];
  return <>
    <InformationSchema path={path} settings={siteData} />
    {business && <><JsonLd data={website(siteData)} /><JsonLd data={business} /></>}
    {list.length > 0 && <JsonLd data={itemList(publicPages[path as 'rent' | 'packages'][0],
      list.map(item => [item.name, rentalPath(item, path as 'rent' | 'packages')]))} />}
    <Site path={path} initialSettings={siteData} initialCategories={gear && bundles && siteData !== defaults ? categories : undefined} initialCatalog={catalog} initialPackages={packages}>
      {['about','faq','privacy','refund'].includes(path) && <InfoPages page={path} s={siteData}/>}
    </Site>
  </>;
}
