import { useRef, useState, type ReactNode } from 'react';
import { normalizeContactPhone } from '../lib/contact-phone';
import { GearImage } from './GearImage';

type Customer = {
  name:string; phone:string; email:string; nic:string;
  delivery:boolean; address:string; notes:string;
};
type FieldKey = Exclude<keyof Customer,'delivery'>;
type Line = {
  key:string; name:string; image?:string; price:number; quantity:number;
  limit:number|null; missing:boolean; quantityInput:ReactNode; remove:()=>void;
};
type Props = {
  customer:Customer; update:(key:keyof Customer, value:string|boolean)=>void;
  lines:Line[]; pickup:string; end:string; days:number; dates:ReactNode;
  address:string; map:string; deliveryFee:number; deposit:number; total:number; payable:number;
  extended:boolean; blocked:string; busy:boolean; submit:()=>Promise<void>;
  money:(amount:number)=>string; error:string;
};

const steps = ['Your gear','Details','WhatsApp'];
const headings = ['Review your gear','Customer details','Confirm via WhatsApp'];

function validate(customer:Customer, extended:boolean) {
  const errors:Partial<Record<FieldKey,string>> = {};
  if (!customer.name.trim()) errors.name = 'Enter your name.';
  if (!normalizeContactPhone(customer.phone)) errors.phone = 'Enter a phone number with 7–15 digits.';
  if (extended && !/^(?:[0-9]{9}[VX]|[0-9]{12})$/i.test(customer.nic?.trim() || ''))
    errors.nic = 'Use 12 digits, or 9 digits followed by V or X.';
  if (extended && customer.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim()))
    errors.email = 'Enter a valid email or leave it blank.';
  if (customer.delivery && !customer.address.trim()) errors.address = 'Enter the delivery address.';
  return errors;
}

export function RentalCheckout(props:Props) {
  const {customer:c, update, extended, lines, money, days, blocked, busy} = props;
  const [step, setStep] = useState(0);
  const [checked, setChecked] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const errors = validate(c,extended);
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
      if (busy || blocked) return;
      if (step===0) return go(1);
      if (firstError) { setChecked(true); go(1,firstError); return; }
      if (step===1) return go(2);
      void props.submit();
    }}>
      <section className="booking-body">
        {step===0 && <>
          {props.dates}
          {lines.map(line=><article className="booking-item" key={line.key}>
            {line.image && <GearImage src={line.image} alt="" sizes="88px"/>}
            <div><h2>{line.name}</h2>
              {!line.missing && <p>{money(line.price)} / day</p>}
              {line.limit!==null && <small className={line.quantity>line.limit?'field-error':''}>{line.limit} available for these dates</small>}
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
            {extended && <>
              {field('nic','NIC number',12,'off')}
              {field('email','Email',254,'email','email')}
            </>}
          </div>
          {extended && <p className="booking-hint">Your NIC identifies you on the rental request. Your NIC and any email you provide are saved with the order and included in the WhatsApp message. <a href="/privacy" target="_blank" rel="noreferrer">Privacy policy ↗</a></p>}
          <fieldset><legend>How will you get your gear?</legend>
            <div className="handover">
              <label><input name="handover" type="radio" checked={!c.delivery} onChange={()=>update('delivery',false)}/>Pickup</label>
              <label><input name="handover" type="radio" checked={c.delivery} onChange={()=>update('delivery',true)}/>Delivery · {money(props.deliveryFee)}</label>
            </div>
          </fieldset>
          {c.delivery?field('address','Delivery address',1000,'street-address'):pickupCard}
          <label>Notes (optional)<textarea rows={3} maxLength={2000} value={c.notes??''} onChange={e=>update('notes',e.target.value)}/></label>
        </>}
        {step===2 && <>
          <div className="booking-review">
            <h2>{c.name}</h2><p>{c.phone}</p>
            {extended && <p>NIC ending in {c.nic.trim().slice(-4)}</p>}
            {extended && c.email && <p>{c.email}</p>}
            {c.notes && <p>{c.notes}</p>}
          </div>
          {c.delivery?<div className="pickup-card"><strong>Delivery address</strong><p>{c.address}</p></div>:pickupCard}
          <p className="booking-hint">The next button saves a pending order and opens WhatsApp. Send the message there so Camping Lodge can confirm your rental.</p>
        </>}
      </section>
      <aside className="booking-summary">
        <div><h2>Rental summary</h2>{step>0 && <button type="button" disabled={busy} onClick={()=>go(0)}>Edit gear</button>}</div>
        <p>{props.pickup} → {props.end} · {days} {days===1?'day':'days'}</p>
        {lines.map(line=><div key={line.key}><span>{line.quantity} × {line.name}</span><strong>{line.missing?'—':money(line.price*line.quantity*days)}</strong></div>)}
        <div className="book-sub"><span>Rental subtotal</span><span>{money(props.total)}</span></div>
        <div><span>{c.delivery?'Delivery':'Pickup'}</span><span>{c.delivery?money(props.deliveryFee):'Free'}</span></div>
        {props.deposit>0 && <div><a href="/refund#deposits-and-returns">Non-refundable deposit</a><span>{money(props.deposit)}</span></div>}
        <div className="book-total" aria-live="polite"><span>Total</span><strong>{money(props.payable)}</strong></div>
        {blocked && <p role="status">{blocked}</p>}
        {props.error && <p role="alert" className="field-error">{props.error}</p>}
        <button type="submit" className="btn gold" disabled={busy||!!blocked}>
          {busy?'Saving…':step===0?'Customer details →':step===1?'Review order →':'Save & open WhatsApp'}
        </button>
        {step>0 && <button type="button" disabled={busy} onClick={()=>go(step-1)}>← Back</button>}
      </aside>
    </form>
  </main>;
}
