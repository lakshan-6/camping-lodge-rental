import type {ReactNode} from 'react';
import {GearIcon} from './AdventureVisual';
import {BrandIcon} from './BrandSections';
import styles from './how-it-works.module.css';

export function HowItWorks({cartIcon}: {cartIcon: ReactNode}) {
  const steps = [
    {title: 'Choose your gear', detail: 'Pick your rental dates and browse available gear or packages.', icon: <GearIcon category="Tents" />},
    {title: 'Add to your cart', detail: 'Choose quantities and review your rental total before checkout.', icon: cartIcon},
    {title: 'Book via WhatsApp', detail: 'Send the booking request from checkout so we can confirm your rental.', icon: <BrandIcon name="whatsapp" />},
    {title: 'Pick up or get delivery', detail: 'Arrange collection in Kandy or ask about delivery when you book.', icon: <BrandIcon name="pin" />},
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
