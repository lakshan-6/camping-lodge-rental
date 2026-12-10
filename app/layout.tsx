import './globals.css';
import type { Metadata } from 'next';
import { settings } from '../lib/server';
import defaults from '../lib/defaults.json';

export async function generateMetadata(): Promise<Metadata> {
  const site = await settings().catch(() => defaults);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';

  return {
    metadataBase: new URL(siteUrl),
    title: `${site.name} | Camping Gear Rentals`,
    description: site.seo,
    icons: site.logo,
    openGraph: { title: site.name, description: site.seo, images: [site.hero] },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
