import { depositMinimum } from '../lib/rental-policy';
import { useRef, useState, type ReactNode } from 'react';
import { normalizeContactPhone } from '../lib/contact-phone';
import { GearImage } from './GearImage';
import { track, trackWhatsApp, type rentalItem } from '../lib/analytics';

type Customer = {
  name:string; phone:string; email:string; nic:string;
  delivery:boolean; address:string; notes:string;
};
type FieldKey = Exclude<keyof Customer,'delivery'>;
type Line = {
  analyticsItem?: ReturnType<typeof rentalItem>;
  key:string; name:string; image?:string; price:number; quantity:number;
  included?: {name:string; quantity:number}[];
  missing:boolean; quantityInput:ReactNode; remove:()=>void;
};
type Props = {
  customer:Customer; update:(key:keyof Customer, value:string|boolean)=>void;
  lines:Line[]; pickup:string; end:string; days:number; dates:ReactNode;
  address:string; map:string; deliveryFee:number; deposit:number; total:number; showHandover:boolean;
  business:string; whatsapp:string; blocked:string;
  money:(amount:number)=>string;
};

// Sri Lankan customers give an NIC number and foreign visitors a passport number.
const nicPattern = /^(?:[0-9]{9}[VX]|[0-9]{12})$/;
const idNumber = (value = '') => value.replace(/[\s-]/g, '').toUpperCase();
const idLabel = (value = '') => nicPattern.test(idNumber(value)) ? 'NIC' : 'Passport';

function rentalWhatsAppUrl(props: Props, customer: Customer, payable: number) {
  const { lines, days, money } = props;
  const packages = lines.filter(line => line.included !== undefined);
  const items = lines.filter(line => line.included === undefined);
  const duration = days + (days === 1 ? ' Day' : ' Days');
  const showGrandTotal = packages.length > 0 &&
    (lines.length > 1 || props.deposit > 0 || (customer.delivery && props.deliveryFee > 0));
  const message = [
    `🏕️ Hello ${props.business}! I'd like to request a rental.`,
    '',
    '👤 *Customer Details:*',
    'Name: ' + customer.name.trim(),
    'Phone: ' + customer.phone.trim(),
    idLabel(customer.nic) + ': ' + idNumber(customer.nic),
    ...(customer.email?.trim() ? ['Email: ' + customer.email.trim()] : []),
    '',
    `📅 *Pickup:* ${props.pickup}`,
    `📅 *Return:* ${props.end}`,
    `📆 *Duration:* ${duration}`,
    '',
    ...packages.flatMap(({name, quantity, price, included = []}, i) => [
      `📦 *${i+1}. ${name} × ${quantity}*`,
      '',
      '🏕️ *Included Items:*',
      ...(included.length
        ? included.map(gear => `- ${gear.name} × ${gear.quantity * quantity}`)
        : ['Please confirm package contents.']),
      '',
      `💵 Daily Rate: ${money(price)}${quantity > 1 ? ' per package' : ''}`,
      `💰 *Package Total: ${money(price * quantity * days)}*`,
      ...(i < packages.length - 1 || items.length ? [''] : []),
    ]),
    ...(items.length ? [
      packages.length ? '🎒 *Extra Rental Items:*' : '🎒 *Items:*',
      ...items.map((line, i) =>
        `${i+1}. ${line.name} × ${line.quantity} – ${money(line.price)} × ${duration} = ${money(line.price * line.quantity * days)}`),
    ] : []),
    ...(customer.delivery
      ? ['🚚 Delivery: ' + money(props.deliveryFee), '📍 Address: ' + customer.address.trim()]
      : props.showHandover ? ['📍 Pickup in Kandy'] : []),
    ...(props.deposit > 0 ? ['💳 Refundable deposit: ' + money(props.deposit)] : ['Refundable deposit to be confirmed separately.']),
    ...(customer.notes?.trim() ? ['💬 Notes: ' + customer.notes.trim()] : []),
    ...(!packages.length || showGrandTotal ? [
      '',
      `💰 *${showGrandTotal ? 'Grand Total' : 'Estimated total'}: ${money(payable)}*`,
    ] : []),
    '',
    '📝 *Customer Note:*',
    'Hi, I would like to confirm availability, rental dates, and payment for these items.',
  ].join('\n');
  return 'https://wa.me/' + props.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(message);
}

const steps = ['Your gear','Details','WhatsApp'];
const headings = ['Review your gear','Customer details','Review your request'];

function validate(customer:Customer) {
  const errors:Partial<Record<FieldKey,string>> = {};
  if (!customer.name.trim()) errors.name = 'Enter your name.';
  if (!normalizeContactPhone(customer.phone)) errors.phone = 'Enter a phone number with 7–15 digits.';
  const id = idNumber(customer.nic);
  if (!nicPattern.test(id) && !/^(?=.*[0-9])[A-Z0-9]{6,20}$/.test(id))
    errors.nic = 'Enter an NIC (12 digits, or 9 digits and V or X) or a passport number.';
  if (customer.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim()))
    errors.email = 'Enter a valid email or leave it blank.';
  if (customer.delivery && !customer.address.trim()) errors.address = 'Enter the delivery address.';
  return errors;
}

export function RentalCheckout(props:Props) {
  const {showHandover, update, lines, money, days, blocked} = props;
  const c = showHandover ? props.customer : {...props.customer, delivery:false, address:''};
  const payable = props.total + props.deposit + (c.delivery ? props.deliveryFee : 0);
  const [step, setStep] = useState(0);
  const [checked, setChecked] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const errors = validate(c);
  const firstError = Object.keys(errors)[0];
  function go(index:number, focus?:string) {
    setStep(index);
    requestAnimationFrame(()=>{
      const target = focus ? document.getElementById('customer-'+focus) : heading.current;
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'start'});
    });
  }
  function field(key:FieldKey,label:string,maxLength:number,autoComplete:string,type='text') {
    const id = 'customer-'+key;
    const problem = checked && errors[key];
    return <label className={'customer-field field-'+key} htmlFor={id}>
      {label}{key==='email'||key==='notes'?' (optional)':' (required)'}
      <input id={id} type={type} autoComplete={autoComplete} maxLength={maxLength}
        value={c[key]??''} required={key!=='email'&&key!=='notes'}
        aria-invalid={!!problem} aria-describedby={problem?id+'-error':undefined}
        onChange={e=>update(key,e.target.value)}/>
      {problem && <span className="field-error" id={id+'-error'}>{problem}</span>}
    </label>;
  }
  const pickupCard = <div className="pickup-card">
    <strong>Kandy pickup</strong><p>{props.address}</p>
    {/^https?:\/\//.test(props.map) && <a href={props.map} target="_blank" rel="noreferrer">Open in Maps ↗</a>}
  </div>;
  return <main className="checkout-flow">
    <ol aria-label="Checkout progress" className="booking-steps">
      {steps.map((title,i)=><li key={title} aria-current={step===i?'step':undefined} data-done={i<step}>
        <span>{i<step?'✓':i+1}</span>{title}
      </li>)}
    </ol>
    <h1 tabIndex={-1} ref={heading}>{headings[step]}</h1>
    <form className="booking-layout" noValidate onSubmit={event=>{
      event.preventDefault();
      if (blocked) return;
      if (step===0) {
        track('begin_checkout', {currency:'LKR', value:props.total, rental_days:days,
          items:lines.flatMap(line=>line.analyticsItem ? [line.analyticsItem] : [])});
        return go(1);
      }
      if (firstError) { setChecked(true); go(1,firstError); return; }
      if (step===1) {
        track('checkout_review', {currency:'LKR', value:props.total, rental_days:days});
        return go(2);
      }
      // The draft holds customer details; report only the estimated value.
      trackWhatsApp('checkout');
      track('whatsapp_draft_open', {currency:'LKR', value:props.total, method:'whatsapp_checkout'});
      const url = rentalWhatsAppUrl(props, c, payable);
      window.open(url, '_blank', 'noopener,noreferrer');
    }}>
      {/* Clarity masks this section in recordings: it holds the customer details and review.
          The mask stays on in every step, so new fields are masked from their first render. */}
      <section className="booking-body" data-clarity-mask="True">
        {step===0 && <>
          {props.dates}
          {lines.map(line=><article className="booking-item" key={line.key}>
            {line.image && <GearImage src={line.image} alt="" sizes="88px"/>}
            <div><h2>{line.name}</h2>
              {!line.missing && <p>{money(line.price)} / day</p>}
            </div>
            <div className="booking-line-actions">{line.quantityInput}
              <button type="button" aria-label={'Remove '+line.name} onClick={line.remove}>Remove</button>
            </div>
          </article>)}
          <a className="booking-link" href="/rent">+ Add more gear</a>
        </>}
        {step===1 && <>
          <div className="customer-grid">
            {field('name','Name',500,'name')}
            {field('phone','Phone number',20,'tel','tel')}
            {field('nic','NIC or passport number',20,'off')}
            {field('email','Email',254,'email','email')}
          </div>
          <p className="booking-hint">Opening WhatsApp shares your request details, including your NIC or passport number and any email you enter, with WhatsApp. The link may remain in your browser history. Send the draft to reach Camping Lodge. <a href="/privacy" target="_blank" rel="noreferrer">Privacy policy ↗</a></p>
          {showHandover && <>
            <fieldset><legend>How will you get your gear?</legend>
              <div className="handover">
                <label><input name="handover" type="radio" checked={!c.delivery} onChange={()=>update('delivery',false)}/>Pickup</label>
                <label><input name="handover" type="radio" checked={c.delivery} onChange={()=>update('delivery',true)}/>Delivery · {money(props.deliveryFee)}</label>
              </div>
            </fieldset>
            {c.delivery?field('address','Delivery address',1000,'street-address'):pickupCard}
          </>}
          <label>Notes (optional)<textarea rows={3} maxLength={2000} value={c.notes??''} onChange={e=>update('notes',e.target.value)}/></label>
        </>}
        {step===2 && <>
          <div className="booking-review">
            <h2>{c.name}</h2><p>{c.phone}</p>
            <p>{idLabel(c.nic)} ending in {idNumber(c.nic).slice(-4)}</p>
            {c.email && <p>{c.email}</p>}
            {c.notes && <p>{c.notes}</p>}
          </div>
          {showHandover && (c.delivery?<div className="pickup-card"><strong>Delivery address</strong><p>{c.address}</p></div>:pickupCard)}
          <p className="booking-hint">Send the draft in WhatsApp. Our team will confirm availability and the final price. Opening WhatsApp does not reserve gear.</p>
        </>}
      </section>
      <aside className="booking-summary">
        <div><h2>Rental summary</h2>{step>0 && <button type="button" onClick={()=>go(0)}>Edit gear</button>}</div>
        <p>{props.pickup} → {props.end} · {days} {days===1?'day':'days'}</p>
        {lines.map(line=><div key={line.key}><span>{line.quantity} × {line.name}</span><strong>{line.missing?'—':money(line.price*line.quantity*days)}</strong></div>)}
        <div className="book-sub"><span>Rental subtotal</span><span>{money(props.total)}</span></div>
        {showHandover && <div><span>{c.delivery?'Delivery':'Pickup'}</span><span>{c.delivery?money(props.deliveryFee):'Free'}</span></div>}
        {!props.deposit && <p className="booking-hint">This estimate excludes the <a href="/refund#deposits-and-returns">refundable deposit</a> (from {depositMinimum}). Confirm the amount on WhatsApp.</p>}
        {props.deposit>0 && <div><a href="/refund#deposits-and-returns">Refundable deposit</a><span>{money(props.deposit)}</span></div>}
        <div className="book-total" aria-live="polite"><span>Estimated total</span><strong>{money(payable)}</strong></div>
        {blocked && <p role="status">{blocked}</p>}
        <button type="submit" className="btn gold" disabled={!!blocked}>
          {step===0?'Customer details →':step===1?'Review request →':'Open WhatsApp'}
        </button>
        {step>0 && <button type="button" onClick={()=>go(step-1)}>← Back</button>}
      </aside>
    </form>
  </main>;
}
