import { formatLkr } from './structured-data';

// Gear category pages such as /rent/tents and /rent/sleeping-bags. The server, the sitemap,
// llms.txt and the shop all use these helpers, so a category has one URL and one wording.

type Gear = { category?: string | null; price: number | string; name: string };

// "Cooking" and "Cooking Gear" are one category. Spelling, spaces and capitals don't matter.
export function categoryKey(name?: string | null) {
  const key = (name ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  return key === 'cooking' ? 'cooking gear' : key;
}

export function categorySlug(name?: string | null) {
  return categoryKey(name).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Category slugs use single hyphens; item URLs end in "--" and the item's id.
export const isCategoryPath = (path: string) => /^\/rent\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.test(path);

// Groups gear by category page. The name keeps the capitalised spelling when there is one.
export function gearCategories<T extends Gear>(catalog: T[]) {
  const groups = new Map<string, { slug: string; name: string; url: string; items: T[] }>();
  for (const item of catalog) {
    const slug = categorySlug(item.category);
    if (!slug) continue;
    const name = item.category!.trim().replace(/\s+/g, ' ');
    const group = groups.get(slug);
    if (!group) groups.set(slug, { slug, name, url: '/rent/' + slug, items: [item] });
    else {
      group.items.push(item);
      if (/^[a-z]/.test(group.name) && /^[A-Z]/.test(name)) group.name = name;
    }
  }
  return [...groups.values()];
}

// What people search for in each official category: [the gear, in a sentence; page title].
const wording: Record<string, [phrase: string, title: string]> = {
  'tents': ['tents', 'Tent Rental in Kandy'],
  'sleeping bags': ['sleeping bags and mats', 'Sleeping Bag & Mat Rental in Kandy'],
  'cooking gear': ['camping stoves and cooking gear', 'Camping Stove & Cooking Gear Rental in Kandy'],
  'lighting': ['camping lights', 'Camping Light & Headlamp Rental in Kandy'],
  'backpacks': ['backpacks', 'Backpack Rental in Kandy'],
  'furniture': ['camping chairs and tables', 'Camping Chair & Table Rental in Kandy'],
  'accessories': ['camping accessories', 'Camping Accessories for Rent in Kandy'],
  'hiking': ['hiking gear', 'Hiking Gear Rental in Kandy'],
};

function words(name: string) {
  const key = categoryKey(name);
  const titled = key.replace(/\b[a-z]/g, letter => letter.toUpperCase());
  return wording[key] ?? [key, `${titled} for Rent in Kandy`];
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const prices = (items: Gear[]) => items.map(item => Number(item.price)).filter(price => price > 0);

export const categoryTitle = (name: string) => words(name)[1];
export const categoryHeading = (name: string) => `Rent ${words(name)[0]} in Kandy`;
export const categoryListName = (name: string) => `${capital(words(name)[0])} for rent in Kandy`;

// The paragraph under the heading.
export function categoryIntro(name: string, items: Gear[]) {
  const daily = prices(items);
  const [low, high] = [Math.min(...daily), Math.max(...daily)];
  const rate = !daily.length ? '' : low === high ? `, at ${formatLkr(low)} per day`
    : `, from ${formatLkr(low)} to ${formatLkr(high)} per day`;
  // Keep "Rs." on the same line as its amount.
  return `${capital(words(name)[0])} for rent in Kandy${rate.replaceAll('Rs. ', 'Rs.\u00a0')}. Pick up in Kandy or ask about delivery. Choose your dates to see the rental total, then send your request on WhatsApp.`;
}

// The search result snippet: the starting price and the cheapest items, within 160 characters.
export function categoryDescription(name: string, items: Gear[]) {
  const sorted = [...items].sort((a, b) => Number(a.price) - Number(b.price));
  const daily = prices(sorted);
  const start = `Rent ${words(name)[0]} in Kandy${daily.length ? ` from ${formatLkr(daily[0])} per day` : ''}`;
  const end = ' Choose your dates and request them on WhatsApp.';
  for (let count = Math.min(sorted.length, 4); count > 0; count--) {
    const names = sorted.slice(0, count).map(item => item.name.trim().replace(/\s+/g, ' '));
    const more = sorted.length > count;
    const listed = more ? `${names.join(', ')} and more`
      : names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
    const text = `${start}: ${listed}.${end}`;
    if (text.length <= 160) return text;
  }
  return `${start}.${end}`;
}
