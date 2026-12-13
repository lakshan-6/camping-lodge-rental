'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import defaults from '../lib/defaults.json';

type Section = {id: string; title: string; body: ReactNode};
type PageContent = {title: string; intro: string; sections: Section[]};

export function InfoPages({page, s}: {page: string; s: any}) {
  const name = s.name || defaults.name;
  const address = s.address || defaults.address;
  const email = s.email || defaults.email;
  const phone = s.phone || defaults.phone;
  const map = s.map_url || s.map || defaults.map;
  const whatsapp = `https://wa.me/${s.whatsapp || defaults.whatsapp}`;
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
          body: <>Choose your pickup and return dates and add the available gear to your cart. At checkout, the site saves your request and prepares a WhatsApp message with your order number. Send that message to us so we can confirm the booking and arrange pickup or delivery.</>,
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
          body: <>A rental request includes your name, phone number, national identity card (NIC) number, rental dates, selected items and any notes you add. You can also provide an email address for the booking. We ask for an address when you request delivery. The contact form collects your name, email, subject and message, plus a phone number if you provide one. Email sign-up asks for your email address and contact number. In your account, you can edit your contact details, save an address and view your order history and favorites.</>,
        },
        {
          id: 'how-we-use-it',
          title: 'How we use your information',
          body: <>We use rental details to check availability, contact you about your request, arrange pickup or delivery and manage returns. We use contact messages to answer your questions. If you sign up for launch notifications, we save the contact information you submit for those updates. Checkout sends a rental request, and we arrange any payment separately with you.</>,
        },
        {
          id: 'browser-storage',
          title: 'Browser storage',
          body: <>The website stores the cart and selected rental dates locally in your browser. It remembers date confirmation in the current browser tab. If you sign in, the authentication service also uses browser storage to keep your session. You can clear the website’s stored data through your browser settings.</>,
        },
        {
          id: 'third-party-services',
          title: 'Services we use',
          body: <>Provider.lk hosts the website, and Supabase provides the database and sign-in service. Your NIC number and optional email address are saved with your rental request in Supabase. When you choose Order via WhatsApp, the booking message includes your name, phone number, NIC number and any email address you entered, along with a booking summary. Google Maps loads the location map on the Contact page. If email notifications are enabled, contact form messages can also be forwarded to our business inbox.</>,
        },
        {
          id: 'privacy-requests',
          title: 'Privacy questions and requests',
          body: <>Email <a href={`mailto:${email}`}>{email}</a> to ask for a copy of your information, request a correction or deletion, or ask how long we keep a record. Include your order number if your request is about a booking.</>,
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
          body: <>Checkout saves a rental request for confirmation through WhatsApp. Review the payment amount and booking terms we send you before paying.</>,
        },
        {
          id: 'changes-and-cancellations',
          title: 'Changes and cancellations',
          body: <>Contact us as soon as you need to change dates or cancel. Share your order number so we can find your booking. We review requests to refund rental payments under the terms provided for your booking and applicable consumer law.</>,
        },
        {
          id: 'deposits-and-returns',
          title: 'Non-refundable deposit and damage charges',
          body: <>If your booking includes a deposit, it is <strong>non-refundable</strong>. If rented equipment is damaged, we charge the <strong>actual cost of the damage</strong>. Please tell us if you notice damage and return all equipment and accessories by the agreed time. For a booking that has already been confirmed, refer to the terms you received with your confirmation.</>,
        },
        {
          id: 'refund-requests',
          title: 'How to request a refund',
          body: <>Send us your order number, the name used to book, the amount and date paid, and the reason for your request. If you have a payment receipt, include the reference. We use those details to locate the payment and review the request against the terms for your booking.</>,
        },
      ],
    },
  };
  const {title, intro, sections} = content[page] || content.refund;

  return <motion.div className="info-page stack" initial={{opacity: 0, y: 15}} animate={{opacity: 1, y: 0}}>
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
  </motion.div>;
}
