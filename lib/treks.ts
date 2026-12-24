import { trekSchema, type Trek, type TrekData } from './trek-schema';
import legacy from './legacy-treks.json';

const standard = { solo: 59, pair: 49, group: 45, porter: 30 };
const extended = { solo: 69, pair: 65, group: 59, porter: 30 };
const camping = { solo: 119, pair: 109, group: 99, porter: 30 };
const knuckles = 'Knuckles Range, Sri Lanka';
const hanthana = 'Hanthana Range, Kandy';
const pekoe = 'Pekoe Trail, Sri Lanka';

export function isPekoeTrail(trip: Trek) {
  return trip.slug === 'pekoe-trail-stage-1' || trip.slug === 'pekoe-trail-stage-2';
}

const guideWithTickets = 'An experienced local guide and entrance tickets';
const included = [
  'Pickup and drop-off at your stay in Kandy, so you don’t have to worry about transportation.',
  guideWithTickets,
  'Sri Lankan meals, water and snacks',
  'Leech socks, anti-leech spray and a first-aid kit',
];
const packing = [
  'Wear trail shoes or boots with good grip, long socks, long trousers and a quick-dry top with sleeves.',
  'A rain jacket and a waterproof bag for your phone and documents',
  'Two to three litres of water per person per day and extra snacks',
  'A hat, sunscreen and any personal medication',
];

const day = {
  location: knuckles, duration: '1 day', type: 'Guided day hike', difficulty: 'Moderate',
  price: null, priceUnit: 'per person' as const, usdRates: standard,
  active: true, images: [], included, packing, conditions: [], notes: [],
};
const falls = {
  ...day,
  included: [...included, 'River bathing where the route and water levels allow'],
  packing: [...packing, 'Swimwear and a small towel'],
  conditions: ['Swim only with your guide’s approval. Never swim in or cross a flooded stream.'],
};
const overnight = {
  ...falls, duration: '2 days / 1 night', difficulty: 'Challenging', type: 'Guided trek and cave camping', usdRates: camping,
  walking: '7–10 hours a day', artwork: 3,
  included: [...falls.included, 'Tents and camping equipment'],
  packing: [...falls.packing, 'A torch or headlamp'],
  notes: ['Without a porter, you carry your own pack, camping kit and sleeping bag.'],
};

function brochureDescription(text: string) {
  return {summary: text, about: text};
}

const trips: Trek[] = [
  {
    ...day, id: '01', slug: 'five-peaks-dawatagala', title: 'Knuckles 5 Peaks – Dawatagala Trail',
    distance: '16 km', walking: 'About 10 hours', fromKandy: '47 km', artwork: 1,
    ...brochureDescription('A full day up on the high ridges that gave the Knuckles its name. You summit two of the famous five peaks, with meals taken at base camp and unhurried time at the top to take in the landscape.'),
    highlights: [
      'Two Knuckles summits with time to take in the views',
      'A summit briefing over snacks and coffee or a drink of your choice',
      'Lunch on the trail and a walk through mountain forest',
    ],
  },
  {
    ...falls, id: '02', slug: 'kotaganga-waterfall-trail', title: 'Kotaganga Waterfall Trail',
    distance: '9 km', walking: 'About 6 hours', fromKandy: '56 km', artwork: 2,
    ...brochureDescription('Trace the Kotaganga stream from cascade to cascade. A regular day covers three falls of the chain locals call the Seven Falls, and strong groups can push on for all seven when time and water levels allow.'),
    highlights: ['Three waterfalls on the usual route', 'A natural rock pool', 'A cardamom drying hut along the forest trail'],
  },
  {
    ...falls, id: '03', slug: 'knuckles-peaks-kotaganga-day', title: 'Knuckles 5 Peaks & Waterfall Hunting in One Day',
    distance: '26 km', walking: 'To be confirmed', fromKandy: '56 km', artwork: 1,
    difficulty: 'Challenging', usdRates: extended,
    ...brochureDescription('Two of the range’s best experiences packed into one long, rewarding day. Climb to the Knuckles 5 peaks, then follow the Kotaganga waterfall chain on the way back towards Thangappuwa for who loves to Challenge hike.'),
    highlights: ['Two of the five Knuckles summits', 'The Kotaganga cascades', 'A return walk towards Thangappuwa'],
    conditions: [...falls.conditions, 'Best for fit, experienced walkers. Ask us to confirm walking time when booking.'],
  },
  {
    ...overnight, id: '04', slug: 'knuckles-cave-camp-kotaganga', title: 'Knuckles 5 Peaks, Cave Camp & Waterfall Hunting',
    distance: '36 km', fromKandy: '56 km',
    summary: 'Spend a night beneath a rock overhang between the Knuckles peaks and Kotaganga Falls.',
    about: 'Climb two peaks on day one and pitch your tent beneath a natural rock overhang. Try backwoods cooking at dinner, spend the night in your tent and cook breakfast outdoors. On day two, explore the Kotaganga cascades with time to bathe and rest.',
    highlights: ['Two Knuckles peaks', 'Backwoods cooking for dinner and breakfast', 'A night in a tent at the mouth of a rock cave', 'Kotaganga waterfalls'],
  },
  {
    ...falls, id: '05', slug: 'dumbara-falls-hike', title: 'Dumbara Falls Hike',
    distance: '24 km', walking: 'About 10 hours', fromKandy: '66 km', artwork: 2,
    difficulty: 'Challenging', usdRates: extended,
    ...brochureDescription('A big day out from the Riverston side. The trail crosses the Walpolamulla plain and village before dropping to the deep pool at the foot of Dumbara Falls. Made for strong walkers who want a big payoff in one day.'),
    highlights: ['Riverston viewpoint', 'Walpolamulla village and plain', 'A natural pool at Dumbara Falls', 'Traditional village meals'],
  },
  {
    ...overnight, id: '06', slug: 'duwili-falls-expedition', title: 'Knuckles Duwili Falls Expedition',
    distance: '36 km', fromKandy: '66 km',
    ...brochureDescription('Our longest waterfall journey, linking a string of falls and pools on the way to Duwili Falls. The night is spent camping in the cave just behind the falls.'),
    highlights: ['Riverston viewpoint and Walpolamulla village', 'Kaludiya Pokuna, Dumbara, Sansun and Thattu falls', 'The infinity pool and Duwili Falls', 'Cave camping, river bathing and campfire meals'],
    conditions: [...falls.conditions, 'Good fitness is essential for two long days of walking.'],
  },
  {
    ...day, id: '07', slug: 'manigala-summit', title: 'Manigala Summit & Nature Trail',
    distance: '12 km', walking: '4–6 hours', fromKandy: '66 km', artwork: 1,
    ...brochureDescription('A shorter day that pairs sweeping views from the top of Manigala rock with a relaxed walk through village farmland and forest.'),
    highlights: ['Riverston viewpoint', 'Manigala summit', 'Walpolamulla trail and village walk', 'Traditional Sri Lankan meals'],
  },
  {
    ...falls, id: '08', slug: 'dothalugala-nature-trail', title: 'Dothalugala Nature Trail',
    distance: '12 km', walking: 'About 6 hours', fromKandy: '60 km', artwork: 2,
    difficulty: 'Moderate to fairly hard',
    ...brochureDescription('Beginning near the Deanston conservation centre above Hunnasgiriya, this forest path links a series of viewpoints and a natural pool. A great first taste of the Knuckles for active beginners.'),
    highlights: ['Montane forest paths', 'Mini World’s End and other viewpoints', 'A swim in a natural pool when conditions allow'],
  },
  {
    ...day, id: '09', slug: 'hanthana-full-route', title: 'Hanthana Range Hike – Full Route',
    location: hanthana, distance: '11 km', walking: '4–5 hours', fromKandy: '7 km', artwork: 0,
    ...brochureDescription('Most travelers stay down in Kandy’s busy streets never realising a hidden mountain world is waiting just minutes above the city. Hanthana Mountain Range hike guides through misty pine forests, lush tea estates, and quiet trails where few tourists ever step, with sweeping 360-degree views of Kandy'),
    highlights: ['Tea plantations and pine forest', 'Four peaks including Galpoththa', 'Panoramic views from the open ridges'],
  },
  {
    ...day, id: '10', slug: 'hanthana-short-route', title: 'Hanthana Ridge Hike – Short Route',
    location: hanthana, distance: '6 km', walking: '3–5 hours', fromKandy: '7 km', artwork: 1, difficulty: 'Easy',
    ...brochureDescription('A gentler way to enjoy Kandy’s home range. The trail winds up through tea and grassland to a single Hanthana summit with wide views over the city and the hills beyond.'),
    highlights: ['Tea estate paths and grassy ridges', 'One Hanthana peak', 'Views across Kandy'],
  },
  {
    ...falls, id: '11', slug: 'heeloya-village', title: 'Heeloya Village & Nature Day',
    location: 'Heeloya, Knuckles Foothills', distance: 'About 5 km', walking: 'About 1 hour (varies)', fromKandy: '42 km',
    artwork: 0, difficulty: 'Easy', type: 'Guided village and nature walk',
    ...brochureDescription('Set in the foothills of the Knuckles World Heritage area, Heeloya is a genuine taste of rural Sri Lankan life. Walk past terraced paddy fields and through forest to a hidden waterfall, then share a home-cooked village lunch.'),
    highlights: ['Terraced paddy fields and village paths', 'A waterfall swim when conditions allow', 'Birdwatching and local plants', 'A home-cooked lunch with a host family'],
  },
  {
    ...day, id: '12A', slug: 'pekoe-trail-stage-1', title: 'Pekoe Trail Stage 1 – Hanthana to Galaha',
    location: pekoe, distance: '12.8 km', walking: '4 hours', fromKandy: '7 km', artwork: 1, difficulty: 'Easy',
    ...brochureDescription('300 km of misty ridges, century-old tea trails, and untouched hill-country villages and you don’t need weeks to experience it. Join us for a guided single stage walk on The Pekoe Trail right from Kandy. Big mountain views, authentic local life, zero to worry about.'),
    highlights: ['Working Ceylon tea plantations and pine forests', 'Ridge views of Kandy, Hanthana and the Knuckles', 'Hillside kovils and estate villages'],
  },
  {
    ...day, id: '12B', slug: 'pekoe-trail-stage-2', title: 'Pekoe Trail Stage 2 – Galaha to Loolkandura',
    location: pekoe, distance: '14.7 km', walking: '6 hours', fromKandy: '31 km', artwork: 0, difficulty: 'Hard',
    ...brochureDescription('300 km of misty ridges, century-old tea trail. Join us for a guided single stage walk on The Pekoe Trail right from Kandy.'),
    highlights: ['Loolkandura tea estate', 'James Taylor’s Seat and historic cottage ruins', 'Steep ridge climbs and views across the Deltota valleys'],
  },
];

const previousExclusions = 'Personal expenses, travel insurance, extra food and extra nights are excluded. We can arrange pickup or drop-off outside Kandy at an additional cost.';
const exclusionPoints = [
  'Personal expenses',
  'Travel insurance',
  'Extra food',
  'Extra nights',
  'Pickup or drop-off outside Kandy (available at an additional cost)',
].join('\n');

const info = [
  {title: 'What’s not included', text: exclusionPoints},
  {title: 'Weather and safety', text: 'Tell us about health conditions or injuries when booking. Mountain weather can change quickly. Your guide may change or cancel the route for safety. Expect leeches, wildlife and limited mobile coverage. Ask for help or a rest whenever needed. Only swim where your guide approves and never cross a flooded stream.'},
  {title: 'Leave no trace', text: 'Carry out all litter, leave plants and wildlife undisturbed, keep noise down and ask before photographing people. Only light a fire where your guide says it is safe.'},
  {title: 'Booking and payment', text: 'Send us your trail, date, group size and pickup location. We’ll confirm availability, conditions and the rate. Pay an advance to reserve your guide and settle the balance before the hike. We’ll share payment options and cancellation terms when you book.'},
];

const secondPhotos = new Set(['03', '04', '06', '07']);
const kotagangaSlug = 'kotaganga-waterfall-trail';
function kotagangaPhotos(images:string[]) {
  const cover = '/treks/kotaganga-new.webp';
  const others = images.filter(src => src !== cover && src !== `/treks/${kotagangaSlug}.webp`);
  return [cover, ...others].slice(0,12);
}

// The first admin save persists the merged catalogue. Later reads must respect
// deletions, changes to prices, and the order chosen by the admin.
export function withBrochure(saved: TrekData): TrekData {
  const catalogue = mergeBrochure(saved);
  // The Pekoe Trail pass is paid separately, including on previously saved trips.
  return {...catalogue, trips:catalogue.trips.map(trip => isPekoeTrail(trip) ? {
    ...trip,
    included:trip.included.map(line => line === guideWithTickets ? 'An experienced local guide' : line),
  } : trip)};
}

function mergeBrochure(saved: TrekData): TrekData {
  // Convert the original paragraph to one point per line without overwriting edited policies.
  if (saved.info.some(section => section.text === previousExclusions)) {
    saved = {...saved, info: saved.info.map(section =>
      section.text === previousExclusions ? {...section, text:exclusionPoints} : section)};
  }
  if (saved.brochureVersion === 3) return saved;
  if (saved.brochureVersion === 1) {
    // Update the brochure copy once, preserving the saved order, prices and admin edits.
    const replacements = new Map([
      ['Pickup and drop-off at your stay in Kandy', included[0]],
      ['Sri Lankan meals, water, energy drinks, snacks and fruit', included[2]],
      ['Trail shoes or boots with good grip, long socks, long trousers and a quick-dry top with sleeves', packing[0]],
      ['Two to three litres of water per person per day and snacks', packing[2]],
      ['On Trail Essentials you carry your own pack, camping kit and sleeping bag.', overnight.notes[0]],
    ]);
    const update = (line:string) => replacements.get(line) ?? line;
    const updated = saved.trips.map(t => {
      const route = trips.find(item => item.slug === t.slug);
      if (!route) return t;
      const revised = {...t, included:t.included.map(update), packing:t.packing.map(update), notes:t.notes.map(update)};
      if (t.slug === kotagangaSlug) revised.images = kotagangaPhotos(t.images);
      if (t.slug === 'knuckles-cave-camp-kotaganga') {
        revised.about = route.about;
        revised.highlights = t.highlights.map(line => line === 'Dinner and breakfast cooked over a campfire'
          ? route.highlights[1] : line === 'A night in tents beneath a rock shelter' ? route.highlights[2] : line);
      }
      return revised;
    });
    const sections = saved.info.filter(s => !['Full Package', 'Trail Essentials and Trail Plus'].includes(s.title));
    saved = {brochureVersion:2, trips:updated, info:sections.length ? sections : info};
  }
  if (saved.brochureVersion === 2) {
    // Apply the PDF text once. Package 04 keeps its custom card and itinerary.
    const updated = saved.trips.map(trip => {
      const route = trips.find(item => item.slug === trip.slug);
      if (!route || route.id === '04') return trip;
      return {...trip, summary: route.summary, about: route.about};
    });
    return {...saved, brochureVersion:3, trips:updated};
  }
  const existing = new Map(saved.trips.map(t => [t.slug, t]));
  const added = trips.map(trip => {
    const old = existing.get(trip.slug);
    existing.delete(trip.slug);
    const photos = [`/treks/${trip.slug}.webp`];
    if (secondPhotos.has(trip.id)) photos.push(`/treks/${trip.slug}-2.webp`);
    const images = Array.from(new Set([...(old?.images ?? []), ...photos])).slice(0,12);
    return {...trip, images:trip.slug === kotagangaSlug ? kotagangaPhotos(images) : images};
  });
  // Older itineraries have their own URLs and may already have bookings.
  const used = new Set(added.map(t => t.id.toLowerCase()));
  let next = 13;
  for (const trip of existing.values()) {
    let id = trip.id;
    while (used.has(id.toLowerCase())) id = String(next++);
    used.add(id.toLowerCase());
    added.push({...trip, id, active:false});
  }
  const custom = saved.info.filter(section => !legacy.info.some(original =>
    original.title === section.title && original.text === section.text));
  return trekSchema.parse({brochureVersion: 3, trips: added, info: [...info, ...custom]});
}

export const initialTreks = withBrochure(trekSchema.parse(legacy));
