import type { Trek } from './trek-schema';
import { isPekoeTrail } from './treks';

// Search-friendly wording for trek pages, built from each trek's own data so every page
// says something different and stays true when the owner edits a trek in Admin.

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const list = (items: string[]) => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
const overnight = (trip: Trek) => /night/i.test(trip.duration);
const inKnuckles = (trip: Trek) => /knuckles/i.test(trip.location);
const walkingTime = (trip: Trek) => trip.walking && !/confirm/i.test(trip.walking) ? lower(trip.walking) : undefined;
// "about 1 hour (varies)" reads "with about 1 hour on foot (varies)"
function onFoot(trip: Trek) {
  const walking = walkingTime(trip);
  if (!walking) return '';
  const [, time, aside] = walking.match(/^(.*?)\s*(\([^)]*\))?$/)!;
  return `, with ${time} on foot${aside ? ' ' + aside : ''}`;
}
// "the Kotaganga Waterfall Trail", "the Knuckles 5 Peaks & Waterfall Hunting in One Day trek"
const named = (trip: Trek) => `the ${trip.title}${/\b(trail|hike|route|walk|trek|expedition|day)$/i.test(trip.title) ? '' : ' trek'}`;
// "a guided day hike", "a guided trek and cave camping trip"
const kindOf = (trip: Trek) => `${lower(trip.type)}${/\b(hike|walk|trek|trip|tour|expedition)$/i.test(trip.type) ? '' : ' trip'}`;
const area = (trip: Trek) => /knuckles/i.test(trip.location) ? 'knuckles' : trip.location.split(',')[0].trim().toLowerCase();
export const pekoePassFee = 'US$10';

// "in the Knuckles Range", "on the Pekoe Trail", "in Heeloya"
function place(trip: Trek) {
  const name = trip.location.split(',')[0].trim();
  return /\btrail$/i.test(name) ? `on the ${name}` : /\brange$/i.test(name) ? `in the ${name}` : `in ${name}`;
}

export function trekPrice(trip: Trek) {
  if (trip.usdRates) {
    const { solo, pair, group } = trip.usdRates;
    return `US$${Math.min(solo, pair, group)} per person`;
  }
  if (trip.price !== null) return `Rs. ${trip.price.toLocaleString('en-US')} ${trip.priceUnit}`;
}

function includes(trip: Trek) {
  const text = trip.included.join(' ');
  return [
    /pick-?up/i.test(text) && /kandy/i.test(text) && 'pickup in Kandy',
    /guide/i.test(text) && 'a local guide',
    /meal/i.test(text) && 'meals',
  ].filter((item): item is string => !!item);
}

// "Knuckles 5 Peaks – Dawatagala Trail: Guided Day Hike from Kandy"
export function trekSearchTitle(trip: Trek) {
  const kind = overnight(trip) ? 'Guided Trek & Camping'
    : /walk/i.test(trip.type) || /\bhike\b/i.test(trip.title) ? 'Guided Day Trip' : 'Guided Day Hike';
  return `${trip.title}: ${kind} from Kandy`;
}

// The search result snippet: the facts people compare treks by. Google cuts snippets at
// about 160 characters, so the list of what is included shortens to fit.
export function trekDescription(trip: Trek) {
  const from = trip.fromKandy ? `, ${trip.fromKandy} from Kandy` : '';
  const facts = [trip.distance, trip.duration, trip.difficulty].filter(Boolean).map(text => lower(text!)).join(', ');
  const start = `${trip.type} ${place(trip)}${from}: ${facts}.`;
  const price = trekPrice(trip);
  if (!price) return start;
  const included = includes(trip);
  const options = [included, included.slice(0, 1), []].map(items =>
    `${start} From ${price}${items.length ? `, with ${list(items)} included` : ''}.`);
  return options.find(text => text.length <= 160) ?? options.at(-1)!;
}

// The opening paragraph of a trek page, written so it can be quoted on its own.
export function trekOverview(trip: Trek) {
  const from = trip.fromKandy ? `, ${trip.fromKandy} from Kandy` : '';
  const route = trip.distance
    ? `The route covers ${lower(trip.distance)} and is rated ${lower(trip.difficulty)}`
    : `It is rated ${lower(trip.difficulty)}`;
  const price = trekPrice(trip);
  const included = includes(trip);
  return [
    `${trip.title} is a ${kindOf(trip)} ${place(trip)}${from}.`,
    `${route}${onFoot(trip)}.`,
    price && `Prices start at ${price}${included.length ? `, including ${list(included)}` : ''}.`,
  ].filter(Boolean).join(' ');
}

// Questions people ask about a trek, answered from its data and the owner's answers.
export function trekQuestions(trip: Trek, outsideKandyExtra: boolean) {
  const text = trip.included.join(' ');
  const waterfalls = /fall|cascade|kotaganga/i.test(trip.title + ' ' + trip.slug);
  const views = /peak|summit|ridge|range/i.test(trip.title);
  const questions: { question: string; answer: string }[] = [];

  questions.push({
    question: `How hard is ${named(trip)}?`,
    answer: [
      `It is rated ${lower(trip.difficulty)}.`,
      trip.distance && `The route covers ${lower(trip.distance)}${onFoot(trip)}.`,
      trip.usdRates && `You can add a porter to carry the bags for an extra US$${trip.usdRates.porter} per group.`,
      'Tell us about any health conditions or injuries when you book.',
    ].filter(Boolean).join(' '),
  });

  questions.push({
    question: `When is the best time for ${named(trip)}?`,
    answer: [
      'You can do it all year. January to May is the driest time, with clearer views and lower water levels.',
      'June to December brings fuller waterfalls and greener hills, but expect mist, wet trails and more leeches.',
      waterfalls && !views && 'For the waterfalls at their best, come between June and December.',
      views && !waterfalls && 'For the clearest views, come between January and May.',
      /leech/i.test(text) && 'Leech socks are included.',
    ].filter(Boolean).join(' '),
  });

  if (/pick-?up/i.test(text) && /kandy/i.test(text)) {
    questions.push({
      question: 'Is pickup from Kandy included?',
      answer: `Yes. Pickup and drop-off at your stay in Kandy are included.${outsideKandyExtra ? ' Pickup from outside Kandy is available at an extra cost.' : ''}`,
    });
  }

  const camping = inKnuckles(trip) && overnight(trip) ? 'Camping in the Knuckles needs a permit, and we arrange it for you.' : '';
  const permit = isPekoeTrail(trip) ? `You need the ${pekoePassFee} Pekoe Trail pass, which is not included in the price.`
    : /ticket/i.test(text) ? `Entrance tickets are included in the price.${camping ? ' ' + camping : ''}`
    : camping;
  if (permit) questions.push({ question: 'Do I need a permit or an entrance ticket?', answer: permit });

  questions.push({
    question: `How do I book ${named(trip)}?`,
    answer: 'Send your date, group size and pickup location on WhatsApp. We confirm availability and the price. You pay 50% to confirm the booking and the rest before the hike. If you cancel at least 3 days before your trek date, we refund the 50% in full. After that, it is not refunded.',
  });
  return questions;
}

// Other treks to suggest on a trek page: the same area first, then the rest in catalogue order.
export function relatedTreks(trip: Trek, treks: Trek[], count = 3) {
  const others = treks.filter(t => t.slug !== trip.slug && t.active);
  return [...others.filter(t => area(t) === area(trip)), ...others.filter(t => area(t) !== area(trip))].slice(0, count);
}
