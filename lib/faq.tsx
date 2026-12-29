import { depositMinimum } from './rental-policy';
import defaults from './defaults.json';

export function faqContent(s: Partial<typeof defaults>) {
  const name = s.name || defaults.name;
  const address = s.address || defaults.address;
  const hours = s.hours || defaults.hours;
  return {
  title: 'Camping rental and trekking FAQ',
  intro: `Quick answers about renting camping gear and booking guided treks with ${name} in Kandy.`,
  sections: [
    {
      id: 'deposit',
      title: 'Do I need to pay a deposit to rent camping gear?',
      body: <>Yes. {name} takes a deposit of at least {depositMinimum} when you rent camping gear, and we confirm the exact amount on WhatsApp before you pay. You get the full deposit back when you return the gear on time and undamaged. See our <a href="/refund#deposits-and-returns">refund policy</a>.</>,
    },
    {
      id: 'id-and-passport',
      title: 'Why do you need my NIC? Can foreigners rent with a passport?',
      body: <>We record the ID of the person who rents the gear, because the equipment leaves our shop with you. Sri Lankan customers give their National Identity Card (NIC) number. Foreign visitors can give their passport number instead when they book. Our <a href="/privacy">privacy policy</a> explains how we handle these details.</>,
    },
    {
      id: 'delivery',
      title: 'Do you deliver camping gear?',
      body: <>Yes, we can deliver camping gear to your location. The delivery charge depends on where you are, so send us the location on WhatsApp for a price. Pickup from our shop at {address} is free.</>,
    },
    {
      id: 'pickup-and-return-times',
      title: 'What are the pickup and return times? What if I return gear late?',
      body: <>Pick up and return gear at our shop in Kandy.{/\d/.test(hours) && <> {hours}.</>} One rental day covers one night, so gear you collect on Saturday is due back on Sunday. If you return gear late, the charge depends on the item and how late it is. Each extra day costs the item’s full daily rental rate.</>,
    },
    {
      id: 'damage',
      title: 'What happens if rented gear is damaged?',
      body: <>You pay the actual cost of the damage. Check the gear when you collect it and tell us about any damage you find, so you are not charged for it. If something breaks during your trip, tell us when you return it.</>,
    },
    ...(s.guide ? [
      {
        id: 'trip-for-couples-and-families',
        title: 'What camping trip do you recommend for a couple or a family?',
        body: <>We recommend our <a href="/guide/knuckles-cave-camp-kotaganga">Knuckles 5 Peaks, Cave Camp &amp; Waterfall Hunting</a> trek. Over two days you climb two Knuckles peaks, sleep in a tent under a natural rock overhang and explore the Kotaganga waterfalls. Planning your own trip? Our Couple and Family <a href="/packages">camping packages</a> bundle the gear you need.</>,
      },
    ] : []),
    {
      id: 'knuckles-camping-permit',
      title: 'Do I need a permit to camp in the Knuckles?',
      body: <>Yes. Camping in the Knuckles Conservation Forest needs a permit from the Forest Department. If you rent gear and camp on your own, you can get the permit yourself, or we can arrange it for you.{s.guide && <> When you book a <a href="/guide">guided trek</a> with us, we arrange the permit for you.</>}</>,
    },
    {
      id: 'best-time-to-trek',
      title: 'When is the best time to trek in the Knuckles? What if it rains?',
      body: <>You can trek all year. January to May is the driest season, with clearer views, little rain and lower water levels. June to December is the best time for waterfalls and green mountains, but expect mist, wet trails and more leeches, so <a href="/rent">rent leech socks</a> with your gear. If heavy rain makes a route unsafe, your guide may change or cancel it.</>,
    },
    ...(s.guide ? [
      {
        id: 'trek-payment-and-cancellation',
        title: 'Do I pay in advance for a trek? Can I cancel?',
        body: <>Yes. Pay 50% of the trek price to confirm your booking, and the balance before the hike. If you cancel at least 3 days before your trek date, we refund your advance in full. If you cancel later, the advance is not refunded.</>,
      },
    ] : []),
  ],
  };
}
