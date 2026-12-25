'use client';

import type { ReactNode } from 'react';
import defaults from '../lib/defaults.json';
import { clarityId, gaId } from '../lib/analytics';

type Section = {id: string; title: string; body: ReactNode};
type PageContent = {title: string; intro: string; sections: Section[]};

export function InfoPages({page, s}: {page: string; s: any}) {
  const name = s.name || defaults.name;
  const address = s.address || defaults.address;
  const email = s.email || defaults.email;
  const phone = s.phone || defaults.phone;
  const map = s.map_url || s.map || defaults.map;
  const whatsapp = `https://wa.me/${s.whatsapp || defaults.whatsapp}`;
  const hours = s.hours || defaults.hours;
  const about = page === 'about';

  const content: Record<string, PageContent> = {
    about: {
      title: 'About us',
      intro: `Camping gear rentals in ${address}.`,
      sections: [
        {
          id: 'rental-gear',
          title: 'What you can rent',
          body: <>{name} rents camping gear from its pickup location in {address}. Browse <a href="/rent">individual gear</a> such as tents, sleeping gear, cookware and lighting, or open <a href="/packages">a camping package</a> to see exactly what it includes.</>,
        },
        {
          id: 'how-to-book',
          title: 'How to book',
          body: <>Choose your pickup and return dates and add gear to your cart. Checkout prepares a WhatsApp message with your dates, gear and estimated total. Send that message to us so we can confirm the booking and arrange pickup or delivery.</>,
        },
        {
          id: 'pickup-and-return',
          title: 'Pickup and return',
          body: <>Contact us to arrange collection and return times or ask about delivery to your address. <a href={map} target="_blank" rel="noopener noreferrer">Get directions to our pickup location</a>.</>,
        },
      ],
    },
    privacy: {
      title: 'Privacy policy',
      intro: `How ${name} handles information you share through this website.`,
      sections: [
        {
          id: 'information-you-share',
          title: 'Information you share',
          body: <>A rental request includes your name, phone number, national identity card (NIC) or passport number, rental dates, selected items and any notes you add. You can also provide an email address for the booking. We ask for an address when you request delivery. The contact form collects your name, email, subject and message, plus a phone number if you provide one. Email sign-up asks for your email address and contact number. In your account, you can edit your contact details, save an address and view past website orders and favorites.</>,
        },
        {
          id: 'how-we-use-it',
          title: 'How we use your information',
          body: <>We use rental details to check availability, contact you about your request, arrange pickup or delivery and manage returns. We use contact messages to answer your questions. If you sign up for launch notifications, we save the contact information you submit for those updates. Send the WhatsApp draft to request a rental. We arrange payment separately with you.</>,
        },
        {
          id: 'browser-storage',
          title: 'Browser storage',
          body: <>The website stores the cart and selected rental dates locally in your browser. It remembers date confirmation in the current browser tab. If you sign in, the authentication service also uses browser storage to keep your session. You can clear the website’s stored data through your browser settings.</>,
        },
        {
          id: 'third-party-services',
          title: 'Services we use',
          body: <>Provider.lk hosts the website, and Supabase provides the database and sign-in service. Your browser keeps cart items and rental dates locally. Checkout does not save new rental orders in Supabase. Opening WhatsApp passes your rental summary, name, phone, NIC or passport number, optional email, notes and any delivery address to WhatsApp. We receive the message when you send it and record bookings in our separate rental management system. Google Maps loads the location map on the Contact page. If email notifications are enabled, contact form messages can also be forwarded to our business inbox.{gaId && <> Google Analytics uses cookies to measure how visitors use the website, such as the pages viewed, items added to the cart and WhatsApp buttons pressed. It does not receive your name, phone number, NIC or passport number, email or messages.</>}{clarityId && <> We partner with Microsoft Clarity and Microsoft Advertising to capture how you use and interact with our website through behavioral metrics, heatmaps, and session replay to improve and market our products and services. Website usage data is captured using first and third-party cookies and other tracking technologies to determine the popularity of products and services and online activity. Additionally, we use this information for site optimization, fraud and security purposes, and advertising. For more information about how Microsoft collects and uses your data, visit the <a href="https://www.microsoft.com/privacy/privacystatement" target="_blank" rel="noreferrer">Microsoft Privacy Statement</a>. Clarity does not run while you are signed in or on the sign-in and account pages, and it masks what you type in the checkout, contact and notification forms.</>}</>,
        },
        {
          id: 'privacy-requests',
          title: 'Privacy questions and requests',
          body: <>Email <a href={`mailto:${email}`}>{email}</a> to ask for a copy of your information, request a correction or deletion, or ask how long we keep a record. For booking enquiries, include the name and dates used to book.</>,
        },
      ],
    },
    refund: {
      title: 'Refund policy',
      intro: 'Our rental deposit and equipment damage terms, and how to request a cancellation or refund.',
      sections: [
        {
          id: 'before-paying',
          title: 'Before paying',
          body: <>Send your rental request through WhatsApp for confirmation. Review the payment amount and booking terms we send you before paying.</>,
        },
        {
          id: 'changes-and-cancellations',
          title: 'Changes and cancellations',
          body: <>Contact us as soon as you need to change dates or cancel. Share your booking name and rental dates so we can find your booking. We review requests to refund rental payments under the terms provided for your booking and applicable consumer law.{s.guide && <> For a guided trek, cancel at least 3 days before the trek date and we refund your 50% advance in full. If you cancel later, the advance is not refunded.</>}</>,
        },
        {
          id: 'deposits-and-returns',
          title: 'Deposits, late returns and damage',
          body: <>If your booking includes a deposit, we <strong>refund it in full</strong> when you return all equipment and accessories on time and undamaged. If you return gear late, each extra day costs the item’s <strong>full daily rental rate</strong>. If rented equipment is damaged, we charge the <strong>actual cost of the damage</strong>. Please tell us if you notice damage when you collect the gear. For a booking that has already been confirmed, refer to the terms you received with your confirmation.</>,
        },
        {
          id: 'refund-requests',
          title: 'How to request a refund',
          body: <>Send us your rental dates, the name used to book, the amount and date paid, and the reason for your request. If you have a payment receipt, include the reference. We use those details to locate the payment and review the request against the terms for your booking.</>,
        },
      ],
    },
    // Each answer starts with the direct answer and makes sense on its own, so search
    // engines and AI assistants can quote it.
    faq: {
      title: 'Camping rental and trekking FAQ',
      intro: `Quick answers about renting camping gear and booking guided treks with ${name} in Kandy.`,
      sections: [
        {
          id: 'deposit',
          title: 'Do I need to pay a deposit to rent camping gear?',
          body: <>Yes. {name} takes a deposit of at least Rs 1,000 when you rent camping gear, and we confirm the exact amount on WhatsApp before you pay. You get the full deposit back when you return the gear on time and undamaged. See our <a href="/refund#deposits-and-returns">refund policy</a>.</>,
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
    },
  };
  const {title, intro, sections} = content[page] || content.refund;

  return <div className="info-page stack">
    <div className="info-hero">
      <p className="eyebrow">{name}</p>
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
    <div className="info-layout">
      <aside className="paper stack">
        <p className="eyebrow">On this page</p>
        {sections.map(section => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
      </aside>
      <div className="stack">
        {sections.map(section => <section className="paper stack" id={section.id} key={section.id}>
          <h2>{section.title}</h2>
          <p>{section.body}</p>
        </section>)}
        <section className="paper stack">
          <h2>Get in touch</h2>
          <p><a href={`mailto:${email}`}>{email}</a> · <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></p>
          <a className="btn gold" href={about ? '/rent' : page === 'refund' ? whatsapp : '/contact'}>
            {about ? 'Explore rental gear' : page === 'refund' ? 'Contact us on WhatsApp' : 'Contact us'}
          </a>
        </section>
      </div>
    </div>
  </div>;
}
