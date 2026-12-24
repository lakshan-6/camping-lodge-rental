import defaults from '../../lib/defaults.json';
import { activeCatalogue, activePackages } from '../../lib/public-rentals';
import { rentalPath } from '../../lib/rental-url';
import { gearCategories } from '../../lib/gear-categories';
import { siteOrigin } from '../../lib/seo';
import { settings } from '../../lib/server';
import { formatLkr, internationalPhone, ownDescription } from '../../lib/structured-data';
import { publicTreks } from '../../lib/trek-store';

export const dynamic = 'force-dynamic';

// A plain-text summary for AI assistants (https://llmstxt.org), built from the live catalogue.
export async function GET() {
  const [site, catalog, packages] = await Promise.all([
    settings().catch(() => defaults),
    activeCatalogue().catch(() => []),
    activePackages().catch(() => []),
  ]);
  const treks = site.guide ? (await publicTreks().catch(() => ({trips: []}))).trips : [];
  const gear = catalog.map(item => ({id: item.id, name: item.name}));
  const link = (name: string, path: string, note?: string) =>
    `- [${name}](${siteOrigin}${path})${note ? ': ' + note : ''}`;
  const phone = internationalPhone(site.phone, site.whatsapp) ?? site.phone;

  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.name} rents tents and camping equipment from ${site.address}${treks.length ? ', and runs the guided treks listed below' : ''}. Prices are in Sri Lankan rupees (LKR) per day unless stated.`,
    '',
    '## How booking works',
    '',
    '- Choose pickup and return dates (1 to 90 days) and add gear or packages to the cart.',
    '- Checkout prepares a WhatsApp message with the dates, gear and estimated total. Sending it is a request, not a confirmed booking.',
    '- The team confirms availability and the final price on WhatsApp. Gear is picked up in Kandy; ask about delivery.',
    '- Checkout asks for a name, phone number and a Sri Lankan NIC or passport number. Foreign visitors can rent with a passport.',
    '- The rental deposit (at least Rs 1,000) is refunded in full when the gear comes back on time and undamaged. Each extra day costs the item\'s full daily rate, and damage is charged at its actual cost.',
    '',
    '## Contact',
    '',
    `- Phone and WhatsApp: ${phone}`,
    `- Email: ${site.email}`,
    `- Address: ${site.address}`,
    `- Opening hours: ${site.hours}`,
    `- Directions: ${site.map}`,
    '',
    '## Main pages',
    '',
    link('Rent camping gear', '/rent', 'all rental items with daily rates'),
    link('Camping packages', '/packages', 'bundles of tents, sleeping gear and cooking kit'),
    ...(site.guide ? [link('Guided treks', '/guide', 'day hikes and overnight treks from Kandy')] : []),
    link('Contact', '/contact'),
    link('FAQ', '/faq', 'deposits, ID and passports, delivery, late returns, damage, Knuckles permits, best months to trek, trek payment and cancellation'),
    link('Refund policy', '/refund', 'deposits, damage charges and cancellations'),
    link('Privacy policy', '/privacy'),
  ];

  if (packages.length) {
    lines.push('', '## Packages', '');
    for (const bundle of packages) {
      const items = Array.isArray(bundle.items) ? bundle.items as {item_id: string; quantity: number}[] : [];
      const contents = items.map(line => {
        const entry = gear.find(item => item.id === line.item_id);
        return entry && `${line.quantity} × ${entry.name}`;
      }).filter(Boolean).join(', ');
      const about = ownDescription(bundle.description);
      lines.push(link(bundle.name, rentalPath(bundle, 'packages'),
        `${formatLkr(bundle.price)} per day${contents ? '. Includes ' + contents : ''}${about ? '. ' + about : ''}`));
    }
  }

  if (catalog.length) {
    lines.push('', '## Rental gear', '');
    type Item = { id: string; name: string; category?: string; price: number | string; description?: string | null };
    // One section per category page ("hiking" and "Hiking" are one), then gear with no category.
    const groups: { heading: string; items: Item[] }[] = gearCategories(catalog as Item[])
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ name, url, items }) => ({ heading: `[${name}](${siteOrigin}${url})`, items }));
    const other = (catalog as Item[]).filter(item => !groups.some(group => group.items.includes(item)));
    if (other.length) groups.push({ heading: 'Other', items: other });
    for (const { heading, items } of groups) {
      lines.push(`### ${heading}`, '');
      for (const item of items.sort((a, b) => a.name.localeCompare(b.name))) {
        const about = ownDescription(item.description);
        lines.push(link(item.name, rentalPath(item), `${formatLkr(item.price)} per day${about ? '. ' + about : ''}`));
      }
      lines.push('');
    }
  }

  if (treks.length) {
    lines.push('## Guided treks', '', 'Pay 50% to book a trek and the rest before the hike. Cancel at least 3 days before the trek date for a full refund of the advance; later cancellations are not refunded.', '');
    for (const trip of treks) {
      const rates = trip.usdRates;
      const price = rates
        ? `from US$${Math.min(rates.solo, rates.pair, rates.group)} per person (1 guest US$${rates.solo}, 2 guests US$${rates.pair}, 3 or more US$${rates.group})`
        : trip.price !== null ? `${formatLkr(trip.price)} ${trip.priceUnit}` : 'price on request';
      const facts = [trip.location, trip.duration, trip.difficulty, trip.distance, price].filter(Boolean).join(' · ');
      lines.push(link(trip.title, '/guide/' + trip.slug, `${facts}. ${trip.summary}`));
    }
  }

  return new Response(lines.join('\n').trimEnd() + '\n', {
    headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600'},
  });
}
