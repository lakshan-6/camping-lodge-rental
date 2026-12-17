import type {ReactNode} from 'react';
import {GearIcon} from './AdventureVisual';
import {BrandIcon} from './BrandSections';
import styles from './how-it-works.module.css';

export function HowItWorks({cartIcon}: {cartIcon: ReactNode}) {
  const steps = [
    {
      title: 'Select your date',
      detail: 'Choose your pickup and return dates to calculate your rental period.',
      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4m8-4v4M3 10h18m-12 5 2 2 4-4" />
      </svg>,
    },
    {title: 'Choose your gear', detail: 'Browse camping gear and packages for your trip.', icon: <GearIcon category="Tents" />},
    {title: 'Add to your cart', detail: 'Choose quantities and review your rental total before checkout.', icon: cartIcon},
    {title: 'Request via WhatsApp', detail: 'Send the booking request from checkout so we can confirm your rental.', icon: <BrandIcon name="whatsapp" />},
  ];

  return <section id="how-it-works" className={`section ${styles.section}`} aria-labelledby="how-it-works-heading">
    <div className={styles.header}>
      <h2 id="how-it-works-heading">How it works</h2>
      <a className={styles.browse} href="/rent">Browse gear <BrandIcon name="arrow" /></a>
    </div>
    <ol className={styles.steps} role="list">
      {steps.map(({title, detail, icon}, index) => <li className={styles.step} key={title}>
        <span className={styles.icon} aria-hidden="true">{icon}</span>
        <span className={styles.number} aria-hidden="true">0{index + 1}</span>
        <div className={styles.copy}>
          <h3>{title}</h3>
          <p>{detail}</p>
        </div>
      </li>)}
    </ol>
  </section>;
}
