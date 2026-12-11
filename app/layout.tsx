import './globals.css';
import type { Metadata } from 'next';
import { settings } from '../lib/server';
import defaults from '../lib/defaults.json';
import { siteOrigin } from '../lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const site = await settings().catch(() => defaults);
  return {
    metadataBase: new URL(siteOrigin),
    title: site.name,
    icons: site.logo,
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
