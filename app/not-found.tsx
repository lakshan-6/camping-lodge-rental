import type { Metadata } from 'next';
import Site from './[[...slug]]/site';
import { settings } from '../lib/server';
import defaults from '../lib/defaults.json';

// Next.js adds noindex to 404 responses itself.
export const metadata: Metadata = { title: `Page not found | ${defaults.name}` };

// Shown for unknown URLs and for gear, packages or treks that are no longer listed.
export default async function NotFound() {
  const site = await settings().catch(() => defaults);
  return <Site path="not-found" initialSettings={site}>
    <main className="not-found">
      <p className="eyebrow">404 · Page not found</p>
      <h1>This trail doesn’t <em>lead anywhere.</em></h1>
      <p>The page may have moved, or the gear is no longer listed. Try one of these instead:</p>
      <div className="row">
        <a className="btn gold" href="/rent">Browse rental gear</a>
        <a className="btn outline" href="/packages">View packages</a>
        {site.guide && <a className="btn outline" href="/guide">Guided treks</a>}
        <a className="btn outline" href="/contact">Contact us</a>
      </div>
    </main>
  </Site>;
}
