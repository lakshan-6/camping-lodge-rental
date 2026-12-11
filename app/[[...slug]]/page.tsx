import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { settings } from '../../lib/server';
import defaults from '../../lib/defaults.json';
import { activeCatalogue, activeItem } from '../../lib/public-rentals';
import { rentalId, rentalPath } from '../../lib/rental-url';
import { publicPages, siteOrigin } from '../../lib/seo';
import Site from './site';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug?: string[] }> };
const privatePages = new Set(['login', 'cart', 'checkout', 'account', 'admin']);
const siteSettings = cache(() => settings().catch(() => defaults));

async function resolveItem(slug: string[]) {
  const id = slug.length === 2 && slug[0] === 'rent' && rentalId(slug[1]);
  if (!id) notFound();
  const item = await activeItem(id);
  if (!item) notFound();
  if ('/' + slug.join('/') !== rentalPath(item)) permanentRedirect(rentalPath(item));
  return item;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug = [] } = await params;
  const site = await siteSettings();
  const path = slug[0] || '';
  if (slug.length === 1 && privatePages.has(path)) {
    return { title: `${path[0].toUpperCase() + path.slice(1)} | ${site.name}`, robots: { index: false } };
  }
  const item = slug.length > 1 ? await resolveItem(slug) : null;
  if (!item && !Object.hasOwn(publicPages, path)) notFound();
  const [heading, summary] = item
    ? [`${item.name} Rental in Kandy`, item.description || `Rent ${item.name} from Camping Lodge in Kandy. Check daily rates and rental dates.`]
    : publicPages[path as keyof typeof publicPages];
  const url = item ? rentalPath(item) : '/' + path;
  const title = `${heading} | ${site.name}`;
  const description = !path && site.seo && site.seo !== defaults.seo ? site.seo : summary;
  return {
    title, description, alternates: { canonical: url },
    robots: path === 'buy' && !site.buy_live ? { index: false } : undefined,
    openGraph: { title, description, url, images: [item?.images?.[0] || site.hero] },
  };
}

export default async function Page({ params }: Props) {
  const { slug = [] } = await params;
  if (slug.length > 1) {
    const item = await resolveItem(slug);
    return <main className="wrap section stack">
      <nav aria-label="Breadcrumb"><a href="/">Camping Lodge</a> / <a href="/rent">Rent gear</a></nav>
      <h1>{item.name}</h1>
      {item.images?.[0] && <img src={item.images[0]} alt={item.name} style={{ maxWidth: 'min(100%, 42rem)', height: 'auto' }} />}
      <p>Rental in Kandy, Sri Lanka · LKR {Number(item.price).toLocaleString('en-LK')} per day</p>
      {item.description && <p>{item.description}</p>}
      {item.specs && <section><h2>Specifications</h2><p style={{ whiteSpace: 'pre-line' }}>{item.specs}</p></section>}
      <div><a className="btn gold" href={'/rent?q=' + encodeURIComponent(item.name)}>Choose rental dates</a></div>
    </main>;
  }
  const path = slug[0] || '';
  if (!Object.hasOwn(publicPages, path) && !privatePages.has(path)) notFound();
  if (path === 'guide' && !(await siteSettings()).guide) notFound();
  const catalog = path === 'rent' ? await activeCatalogue().catch(() => []) : [];
  const site = path === '' ? await siteSettings() : null;
  const business = site && {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': siteOrigin + '/#business',
    name: site.name,
    url: siteOrigin,
    telephone: site.phone,
    address: site.address,
    logo: new URL(site.logo || defaults.logo, siteOrigin).href,
  };
  return <>
    {business && <script type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, '\\u003c') }} />}
    <Site path={path} initialCatalog={catalog} />
  </>;
}
