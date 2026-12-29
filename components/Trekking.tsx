import type {Trek, TrekData} from '../lib/trek-schema';
import {isPekoeTrail} from '../lib/treks';
import {pekoePassFee, relatedTreks, trekOverview, trekPrice, trekQuestions} from '../lib/trek-copy';
import {BrandIcon} from './BrandSections';
import {ProductGallery, SlidingCover} from './RentalDisplay';
import TrailGrid from './TrailGrid';
import styles from './Trekking.module.css';

const landscapes = [
  ['#f2ca84','#eba36d','#ba8052','#657143','#314935','M0 94 Q84 18 175 82 T400 36 V160H0Z'],
  ['#b3ddd3','#f2e6b4','#7aa49c','#45766a','#214c42','M0 90 L60 54 90 72 137 42 168 60 207 33 262 72 299 54 400 98 V160H0Z'],
  ['#a4bdce','#f3c497','#798794','#465c6a','#243e49','M0 70 L63 44 109 79 186 40 197 48 227 25 309 79 350 42 400 69 V160H0Z'],
  ['#344364','#b88b91','#545576','#353d5a','#18263c','M0 52 L85 92 160 44 205 69 273 38 400 97 V160H0Z'],
];

function Landscape({trip}: {trip:Trek}) {
  const {artwork:index, slug} = trip;
  const [sky, horizon, far, middle, near, ridge] = landscapes[index];
  const night = index === 3;
  return <svg className={styles.landscape} viewBox="0 0 400 160" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id={`sky-${slug}`} x2="0" y2="1"><stop stopColor={sky}/><stop offset=".77" stopColor={horizon}/></linearGradient>
    </defs>
    <rect width="400" height="160" fill={`url(#sky-${slug})`}/>
    <circle cx={index % 2 ? 310 : 130} cy="46" r={night ? 15 : 27} fill="#fff2ca"/>
    {night && Array.from({length:35},(_,i)=><circle key={i} cx={i*83%400} cy={i*i*7%63+4} r=".85" fill="white"/>)}
    <path d={ridge} fill={far}/>
    <path d={index%2 ? 'M0 42 Q100 61 153 96 T400 72V160H0Z' : 'M0 83 Q90 115 210 71 T400 66V160H0Z'} fill={middle}/>
    <path d="M0 122 Q98 76 196 112 T400 76V160H0Z" fill={near}/>
    {index===0 ? <path d="M0 136 Q74 95 175 118 M0 146 Q74 105 178 125 M0 158 Q88 113 193 135" stroke="#acb774" fill="none" strokeWidth="3"/> :
      Array.from({length:17},(_,i)=><path key={i} fill={near} transform={`translate(${i<9?i*12:400-(i-9)*11} ${i<9?123-i*2:82+(i-9)*6}) scale(${.45+(i*7%13)/19})`} d="M0 -60 L-9 -33H-5L-14 -15H-9L-18 0H18L9 -15H14L5 -33H9Z"/>)}
    {night ? <g><path d="M145 143L184 91L221 143Z" fill="#ffca65"/><path d="M184 91L245 100L271 140L221 143Z" fill="#d67c42"/><path d="M163 143L184 106L198 143Z" fill={near}/></g> :
      <path d="M132 160 Q286 129 207 120 Q187 117 217 111 Q200 118 222 119 Q315 128 185 160Z" fill={horizon} opacity=".8"/>}
  </svg>;
}

function Facts({trip}:{trip:Trek}) {
  return <ul className={styles.facts}>
    {trip.price !== null && <li>Rs. {trip.price.toLocaleString('en-US')} {trip.priceUnit}</li>}
    <li>{trip.duration}</li><li>{trip.difficulty}</li>
    {trip.distance && <li>{trip.distance}</li>}
  </ul>;
}

function whatsapp(phone:string, message:string) {
  return `https://wa.me/${phone.replace(/\D/g,'')}?text=${encodeURIComponent(message)}`;
}

function Rates({trip}:{trip:Trek}) {
  const rates = trip.usdRates;
  if (!rates) return null;
  return <>
    <h2>Full Package</h2>
    <table className={styles.rates}>
      <thead><tr><th>Group size</th><th>USD per person</th></tr></thead>
      <tbody>
        <tr><td>1 guest</td><td>${rates.solo}</td></tr>
        <tr><td>2 guests</td><td>${rates.pair}</td></tr>
        <tr><td>3 or more</td><td>${rates.group}</td></tr>
      </tbody>
    </table>
    <p>Carry your own pack or add a porter for your group for an extra <strong>US${rates.porter}</strong>.</p>
  </>;
}

function Enquire({trip, phone}:{trip:Trek; phone:string}) {
  const message = `Hi Camping Lodge! Could you confirm the price and availability for ${trip.title} (Package ${trip.id})?\nPreferred date: \nGroup size: \nPickup location: \nPackage style: with or without porter`;
  return <a className={`btn gold ${styles.enquire}`} href={whatsapp(phone,message)} aria-label={`Ask on WhatsApp about ${trip.title}`}>
    <BrandIcon name="whatsapp"/>Ask on WhatsApp
  </a>;
}

// Answers built from the trek's own details, so each page answers what people search for.
function Questions({trip,outsideKandyExtra}:{trip:Trek;outsideKandyExtra:boolean}) {
  return <section className={styles.questions}>
    <h2>Questions about this trek</h2>
    {trekQuestions(trip, outsideKandyExtra).map(({question,answer})=><div key={question}>
      <h3>{question}</h3>
      <p>{answer}</p>
    </div>)}
  </section>;
}

function Related({trip,treks}:{trip:Trek;treks:Trek[]}) {
  const related = relatedTreks(trip, treks);
  return <section className={styles.related}>
    <h2>More treks from Kandy</h2>
    {related.length > 0 && <ul>
      {related.map(t=><li key={t.slug}>
        <a href={`/guide/${t.slug}`}>{t.title}</a>
        <span>{[t.duration, t.difficulty, trekPrice(t) && 'from ' + trekPrice(t)].filter(Boolean).join(' · ')}</span>
      </li>)}
    </ul>}
    <p>Prefer to camp on your own? <a href="/rent">Rent camping gear</a> or <a href="/packages">see our camping packages</a>.</p>
  </section>;
}

function Trail({trip,phone,outsideKandyExtra}:{trip:Trek;phone:string;outsideKandyExtra:boolean}) {
  const sections = [
    {title:trip.slug === 'heeloya-village' ? 'Highlights' : 'Trekking highlights', items:trip.highlights},
    {title:'What’s included', items:trip.included},
    {title:'What to bring', items:trip.packing},
    {title:'Hike conditions and difficulty', items:trip.conditions},
    {title:'Important information', items:trip.notes},
  ];
  return <>
    <a href="/guide" className={styles.back}>← All treks</a>
    <div className={styles.detail}>
      <article>
        <p className="eyebrow">Package {trip.id} · {trip.location}</p>
        <h1>{trip.title}</h1>
        <Facts trip={trip}/>
        <p>{trekOverview(trip)}</p>
        {trip.walking && <p><strong>Walking time</strong> · {trip.walking}</p>}
        {trip.fromKandy && <p><strong>From Kandy</strong> · {trip.fromKandy}</p>}
        {!trip.distance && <p>Ask us to confirm the distance for this route.</p>}
        <h2>About this adventure</h2>
        <p>{trip.about}</p>
        {sections.filter(section=>section.items.length).map(({title,items})=><section key={title}>
          <h2>{title}</h2>
          <ul className={styles.list}>{items.map(text=><li key={text}>{text}</li>)}</ul>
        </section>)}
        <Questions trip={trip} outsideKandyExtra={outsideKandyExtra}/>
      </article>
      <aside className={styles.panel}>
        {trip.images.length ? <ProductGallery key={trip.slug} autoSlide images={trip.images} name={trip.title} fallback={null}/> : <Landscape trip={trip}/>}
        <div className={styles.body}>
          {trip.usdRates ? <Rates trip={trip}/> : <h2>Plan your trek</h2>}
          {isPekoeTrail(trip) && <p>The <strong>{pekoePassFee} Pekoe Trail pass fee</strong> is not included.</p>}
          <p>Send your date, group size and pickup location to confirm availability and price.</p>
          <Enquire trip={trip} phone={phone}/>
        </div>
      </aside>
    </div>
  </>;
}

export default function Trekking({trip,phone,catalogue}:{trip?:Trek;phone:string;catalogue:TrekData}) {
  const {trips:treks,info:trekInfo} = catalogue;
  const exclusions = trekInfo.find(({title}) => /^what['’]s not included$/i.test(title));
  const expandable = trekInfo.filter(section => section !== exclusions);
  const outsideKandyExtra = !!exclusions && /outside kandy/i.test(exclusions.text);
  return <main className={styles.treks}>
    {trip ? <Trail trip={trip} phone={phone} outsideKandyExtra={outsideKandyExtra}/> : <>
      <header>
        <p className="eyebrow">Camping Lodge · Sri Lanka</p>
        <h1>Guided <em>Treks</em> from Kandy</h1>
        <p>Explore the Knuckles, Hanthana, Heeloya and the Pekoe Trail with a local guide. Choose a day walk or spend a night camping by the falls.</p>
      </header>
      {!treks.length && <p>No treks are currently listed. <a href="/contact">Contact us for upcoming trips.</a></p>}
      <TrailGrid routes={treks.map(({location,duration})=>({location,duration}))}>
        {treks.map((t,index)=><article key={t.slug} className={styles.panel}>
          {t.images.length ? <SlidingCover priority={index === 0} eager={index < 2} className={styles.cover} images={t.images} name={t.title}/> : <Landscape trip={t}/>}
          <div className={styles.body}>
            <p className="eyebrow">Package {t.id} · {t.location.split(',')[0]}</p>
            <h2><a href={`/guide/${t.slug}`}>{t.title}</a></h2>
            <Facts trip={t}/>
            <p>{t.summary}</p>
            {t.usdRates && <div className={styles.price}>From <strong>US${Math.min(t.usdRates.solo,t.usdRates.pair,t.usdRates.group)}</strong> per person</div>}
            <div className={styles.actions}>
              <a className="btn outline" href={`/guide/${t.slug}`} aria-label={`View trek → ${t.title}`}>View trek →</a>
              <Enquire trip={t} phone={phone}/>
            </div>
          </div>
        </article>)}
      </TrailGrid>
    </>}
    {exclusions && <section className={styles.exclusions}>
      <h2>{exclusions.title}</h2>
      <ul className={styles.list}>
        {trip && isPekoeTrail(trip) && <li>Entrance ticket ({pekoePassFee})</li>}
        {exclusions.text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map((point,i)=>
          <li key={i}>{point}</li>)}
      </ul>
    </section>}
    {expandable.length > 0 && <section className={styles.info}>
      <h2>Before you go</h2>
      {expandable.map(({title,text})=>
        <details key={title}><summary>{title}</summary><p>{text}</p></details>)}
    </section>}
    {trip && <Related trip={trip} treks={treks}/>}
  </main>;
}
