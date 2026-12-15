import type { MetadataRoute } from 'next';
import defaults from '../lib/defaults.json';
import { activeCatalogue, activePackages } from '../lib/public-rentals';
import { rentalPath } from '../lib/rental-url';
import { publicPages, siteOrigin } from '../lib/seo';
import { settings } from '../lib/server';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, catalog, packages] = await Promise.all([
    settings().catch(() => defaults), activeCatalogue(), activePackages(),
  ]);
  const pages = Object.keys(publicPages).filter(path =>
    (path !== 'guide' || site.guide) && (path !== 'buy' || site.buy_live)
  );
  return [
    ...pages.map(path => ({ url: siteOrigin + '/' + path })),
    ...packages.map(bundle => ({ url: siteOrigin + rentalPath(bundle, 'packages') })),
    ...catalog.map(item => ({ url: siteOrigin + rentalPath(item) })),
  ];
}
