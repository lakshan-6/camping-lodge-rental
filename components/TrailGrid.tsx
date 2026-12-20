'use client';

import { Children, useState, type ReactNode } from 'react';
import styles from './Trekking.module.css';

type Route = {location:string; duration:string};

const filters = [
  {label:'All treks', matches: () => true},
  ...['Knuckles','Hanthana','Heeloya','Pekoe Trail'].map(area => ({
    label:area, matches: (route:Route) => route.location.startsWith(area),
  })),
  {label:'Overnight', matches: (route:Route) => /night/i.test(route.duration)},
];

export default function TrailGrid({routes, children}:{routes:Route[]; children:ReactNode}) {
  const [selected, select] = useState(0);
  const visible = routes.map(filters[selected].matches);
  return <>
    {routes.length > 1 && <div className={styles.filters} role="group" aria-label="Filter treks">
      {filters.map(({label,matches}, i) => routes.some(matches) &&
        <button key={label} type="button" aria-pressed={selected===i} onClick={()=>select(i)}>{label}</button>
      )}
      <span aria-live="polite">{visible.filter(Boolean).length} of {routes.length} treks</span>
    </div>}
    <div className={styles.grid}>
      {Children.toArray(children).filter((_,i)=>visible[i])}
    </div>
  </>;
}
