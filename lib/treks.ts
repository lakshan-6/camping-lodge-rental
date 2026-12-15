const services = [
  'Pickup and drop-off at your preferred location',
  'Transport for the scheduled trek',
  'An experienced local trekking guide',
  'Basic group first-aid support',
];

const dayHike = {
  duration: '1 day',
  type: 'Mountain hiking and nature exploration',
  included: [...services, 'Lunch and a fruit pack', 'Leech socks', 'Trail access and entry permit arrangements where required'],
  packing: [
    'Comfortable hiking shoes with good grip and lightweight trekking clothes',
    'A small backpack and reusable bottles with enough drinking water',
    'A waterproof jacket or raincoat, sunscreen and a hat',
    'Personal medication if needed, energy snacks and a camera or phone',
  ],
  notes: [
    'Start early for more daylight and a better chance of clear views.',
    'Wildlife and bird sightings are not guaranteed.',
    'Your guide may adjust the route to suit the weather and trail conditions. Follow their instructions throughout the hike.',
  ],
};

const knuckles = 'Knuckles Mountain Range, Sri Lanka';
const fivePeaks = {
  ...dayHike, location: knuckles, difficulty: 'Moderate', distance: null,
  conditions: [
    'You’ll need reasonable fitness and stamina for a full day of climbs and descents. Previous hiking experience helps but is optional.',
    'Expect uneven, rocky or muddy ground. Forest paths and exposed ridges can be slippery, and the weather can change quickly.',
  ],
};

export const treks = [
  {
    ...dayHike, id: '0', slug: 'hanthana-mountain-hike', title: 'Hanthana Mountain Hike',
    location: 'Hanthana Mountain Range, Kandy, Sri Lanka', difficulty: 'Easy to moderate', distance: '12.8 km',
    summary: 'Walk through tea country and climb grassy ridges for a view across Kandy.',
    about: 'Leave the city behind on a trail that winds through tea plantations, quiet forest and open slopes. As you gain height, the hills open out into views of Kandy and the surrounding valleys. On a clear day you may even spot the Knuckles range in the distance.',
    highlights: [
      'Tea estate paths and rolling grasslands',
      'Mountain viewpoints overlooking Kandy and the surrounding highlands',
      'Native plants, local birdlife and opportunities for landscape photography',
    ],
    conditions: [
      'A good choice for beginners and casual hikers with enough stamina for about 12.8 km of gradual climbs and descents.',
      'Some stretches are rocky, uneven or exposed to the sun. Rain can make the trail muddy and slippery, and mountain weather can change quickly.',
    ],
    notes: [...dayHike.notes, 'Some trails require prior permission. Respect tea estate workers and local communities.'],
  },
  {
    ...fivePeaks, id: '01', slug: 'five-peaks-dawatagala', title: 'Five Peaks: The Dawatagala Trail',
    summary: 'Follow misty ridges through mountain grasslands, forest and clear streams.',
    about: 'On the way to Five Peaks, open grassland gives way to cool forest paths and natural streams. Watch the mist lift from the ridges and look for native birds among the mountain vegetation. The changing landscape makes this a rewarding day for nature lovers and photographers.',
    highlights: [
      'Views of the Knuckles peaks across open mountain grasslands',
      'Forest trails, secluded streams and mist-covered ridges',
      'Montane plants, native birds and opportunities for wildlife photography',
    ],
  },
  {
    ...fivePeaks, id: '02', slug: 'five-peaks-thangappuwa', title: 'Five Peaks: The Thangappuwa Trail',
    summary: 'Take the more demanding Five Peaks route through forest and along open ridgelines.',
    about: 'Climb rugged sections of trail through the Knuckles forests. The trees give way to open grasslands and long views across the range. This route suits hikers who enjoy a sustained climb and want to explore the streams and waterfalls tucked into the mountains.',
    highlights: [
      'Challenging climbs and panoramic ridge viewpoints',
      'Misty forest, mountain streams and hidden waterfalls',
      'Native vegetation, birds and wildlife along the trail, with opportunities for photography',
    ],
  },
  {
    id: '03', slug: 'untamed-expedition', title: 'The Untamed Expedition',
    location: knuckles, duration: '3 days / 2 nights', difficulty: 'Hard', distance: '42 km',
    type: 'Multi-day mountain trekking and wilderness camping',
    summary: 'Trek to Duwili Ella with planned nights at the Cardamom Hut and in a cave beside the falls.',
    about: 'Spend three days walking remote trails through cloud forest, pygmy forest and grassland. Visit the historic Cardamom Hut and follow the streams to Duwili Ella and its natural infinity pool. With access approval and suitable conditions, you’ll spend a night in a natural cave beside the waterfall.',
    highlights: [
      'The historic Cardamom Hut deep in the Knuckles range',
      'Duwili Ella, its natural infinity pool and a planned cave camp',
      'Hidden streams, varied mountain forests and the region’s flora and fauna',
    ],
    included: [...services, 'Meals according to the confirmed meal plan', 'Trekking and camping permit arrangements',
      'Camping equipment and planned overnight stays at the Cardamom Hut and the cave campsite'],
    packing: [
      'Hiking shoes, trekking clothes and a small trekking backpack',
      'Warm layers for mountain nights, extra socks and underwear, and a waterproof jacket',
      'Reusable water bottles and personal energy snacks',
      'A headlamp or flashlight with spare batteries, plus a power bank',
      'Personal toiletries, a quick-dry towel and any personal medication',
      'Sunscreen, insect repellent and a camera or mobile phone',
    ],
    conditions: [
      'Recommended for physically fit hikers with previous experience. You’ll carry your personal belongings for about 42 km over three days.',
      'Expect steep climbs and descents, uneven forest terrain and possible stream crossings. Sudden rain can make trails muddy and slippery.',
      'You’ll need the stamina for extended walking and should be comfortable camping with limited facilities in natural surroundings.',
    ],
    notes: [
      'Book in advance so we can arrange forest access and camping permits. Both overnight locations depend on approval and local conditions.',
      'Swimming depends on the weather, water levels and your guide’s approval.',
      'The route may change for safety or trail conditions. Follow your guide’s instructions, carry out all waste and remember that wildlife sightings are not guaranteed.',
    ],
  },
];

export const trekInfo = [
  {title: 'What we provide', text: 'All treks include pickup and drop-off at your preferred location, transport, local guidance, permit arrangements and basic group first-aid support. Meals depend on the package. The overnight expedition also includes camping equipment.'},
  {title: 'Weather and trail conditions', text: 'In the Knuckles wilderness, weather and trail access can change without notice. Prepare for sudden rain, cool winds at altitude, slippery rocks, mud, leeches and other insects. Some sections are physically demanding and mobile coverage can be limited.'},
  {title: 'Responsible trekking', text: 'Stay on designated trails and follow your guide. Carry out rubbish, leave plants untouched and never disturb or feed wildlife. Keep noise low, protect streams from pollution and respect local communities.'},
  {title: 'Booking and reservations', text: 'Reserve early, especially for multi-day trips that require permits. Availability depends on weather, trail access and permit approval. Confirm the price for your date, group size and guest category. Tell us about dietary requirements and any mobility limitations or other factors that could affect your hike. We may change or postpone a hike if conditions are unsafe.'},
  {title: 'Cancellations and refunds', text: 'We’ll explain the cancellation, postponement and refund conditions at booking and confirm them with you before payment.'},
];
