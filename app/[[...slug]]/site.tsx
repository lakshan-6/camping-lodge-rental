'use client';
import {BrandLogo, BrandIcon, SocialBadges, ContactDetails, VisitSection, ContactLocationMap, PremiumFooter} from '../../components/BrandSections';
import { AdventureGallery as Gallery } from '../../components/AdventureGallery';
import { HowItWorks } from '../../components/HowItWorks';
import GoogleReviews from '../../components/GoogleReviews';
import {memo,useEffect,useRef,useState} from 'react';import dynamic from 'next/dynamic';import defaults from '../../lib/defaults.json';
import { requirements, availableUnits, reorderLines } from '../../lib/rental-stock';
import { getCampingGuide } from '../../lib/camping-guides';
import { GearImage } from '../../components/GearImage';
const AdventureGallery = memo(Gallery);
const TrekAdmin = dynamic(() => import('../../components/TrekAdmin'));
const InfoPages = dynamic(() => import('../../components/InfoPages').then(mod => mod.InfoPages));
import {AdventureVisual,GearIcon} from '../../components/AdventureVisual';
const RentalCheckout = dynamic(() => import('../../components/RentalCheckout').then(mod => mod.RentalCheckout));
import { ProductGallery, GearSkeleton, GearCover } from '../../components/RentalDisplay';
import { rentalPath } from '../../lib/rental-url';
import authStyles from './auth-panel.module.css';
import { normalizeContactPhone } from '../../lib/contact-phone';
const authUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const authConfigured = authUrl && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(authUrl) && authKey && !authKey.startsWith('YOUR_');


function FloatingChat({href}: {href:string}) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const button = link.current;
    if (!button || !('IntersectionObserver' in window)) return;
    // Observe only the corner occupied by chat. No scroll handler or per-frame layout reads.
    const controls = [
      '.hero-copy .row a', '.photo-controls', '.gear-search', '.gear-card-actions',
      '.product-add', '.cart-quantity', '.booking-summary', '.booking-line-actions',
      '.date-confirm', '.customer-field', '.handover', 'input', 'textarea', 'select', 'form .btn',
    ].join(',');
    let observer: IntersectionObserver;
    const covered = new Set<Element>();
    const measure = () => {
      observer?.disconnect();
      covered.clear();
      button.removeAttribute('data-covered');
      const {top, left} = button.getBoundingClientRect();
      observer = new IntersectionObserver((entries, source) => {
        if (source !== observer) return;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.isConnected) covered.add(entry.target);
          else covered.delete(entry.target);
        }
        button.toggleAttribute('data-covered', covered.size > 0);
      }, {rootMargin: `-${Math.max(0,top-6)}px 0px 0px -${Math.max(0,left-6)}px`});
      document.querySelectorAll(controls).forEach(el => observer.observe(el));
    };
    measure();
    const changes = new MutationObserver(records => {
      for (const el of covered) if (!el.isConnected) covered.delete(el);
      button.toggleAttribute('data-covered', covered.size > 0);
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(controls)) observer.observe(node);
          node.querySelectorAll(controls).forEach(el => observer.observe(el));
        }
      }
    });
    changes.observe(document.body,{subtree:true,childList:true});
    window.addEventListener('resize',measure);
    return () => {
      changes.disconnect();
      observer.disconnect();
      window.removeEventListener('resize',measure);
    };
  }, []);
  return <a ref={link} className="wa wa-icon" href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat with Camping Lodge on WhatsApp" title="Chat on WhatsApp"><BrandIcon name="whatsapp"/></a>;
}

function categoryKey(name: string) {
  const key = name.trim().toLowerCase();
  return key === 'cooking' ? 'cooking gear' : key;
}

type PackageLine = {item_id: string, quantity: number};
type InventoryEntry = {id: string, name: string, active: boolean};
type PricedInventoryEntry = InventoryEntry & {price: number | string};

function PackageInventoryWarnings({items, catalog, onChange}: {
  items: PackageLine[] | string;
  catalog: InventoryEntry[];
  onChange: (items: PackageLine[]) => void;
}) {
  if (!Array.isArray(items)) return null;
  const unavailable = items.filter(line => !catalog.some(item => item.id === line.item_id && item.active));
  if (!unavailable.length) return null;

  return <div className="notice">
    <p>This package cannot be booked while it contains missing or inactive gear.</p>
    {unavailable.map((line, index) => {
      const entry = catalog.find(item => item.id === line.item_id);
      return <div className="row" key={line.item_id + ':' + index}>
        <span>{line.quantity} × {entry ? entry.name + ' (inactive)' : 'Missing gear (' + line.item_id + ')'}</span>
        <button type="button" onClick={() => onChange(items.filter(item => item !== line))}>Remove from package</button>
      </div>;
    })}
  </div>;
}

function parsePackageItems(value: unknown): PackageLine[] | null {
  try {
    const items = typeof value === 'string' ? JSON.parse(value) : value;
    return Array.isArray(items) && items.every(line =>
      line && typeof line.item_id === 'string' && Number.isInteger(line.quantity) && line.quantity > 0
    ) ? items : null;
  } catch {
    return null;
  }
}

function PackagePricingFields({items, catalog, price, onItemsChange, onPriceChange}: {
  items: unknown;
  catalog: PricedInventoryEntry[];
  price: number | string;
  onItemsChange: (items: PackageLine[]) => void;
  onPriceChange: (price: string) => void;
}) {
  const lines = parsePackageItems(items);
  const quantities = new Map<string, number>();
  for (const line of lines ?? []) {
    quantities.set(line.item_id, (quantities.get(line.item_id) ?? 0) + line.quantity);
  }
  const total = catalog.reduce((sum, item) => sum + Number(item.price) * (quantities.get(item.id) ?? 0), 0);
  const hasMissingGear = lines?.some(line => !catalog.some(item => item.id === line.item_id));

  return <fieldset className="fields min-w-0">
    <legend className="font-bold">Package items and pricing</legend>
    {!lines && <p role="alert">Enter a valid items list to calculate the daily total.</p>}
    <PackageInventoryWarnings items={lines ?? []} catalog={catalog} onChange={onItemsChange} />
    <p className="row space">
      <strong>{hasMissingGear ? 'Daily total for listed gear' : 'Daily total if rented separately'}</strong>
      <output className="price" aria-live="polite">{lines ? `${money(total)} / day` : '—'}</output>
    </p>
    <label>
      Package rental price (Rs. per day)
      <input type="number" min="0" step="0.01" required value={price ?? ''} onChange={event => onPriceChange(event.target.value)} />
    </label>
    <div className="stack max-h-80 overflow-y-auto">
      {catalog.map(item => {
        const quantity = quantities.get(item.id) ?? 0;
        return <div className="row space" key={item.id}>
          <div className="min-w-0">
            <p>{item.name}{!item.active && ' (inactive)'}</p>
            <p className="muted">{quantity
              ? `${quantity} × ${money(item.price)} = ${money(Number(item.price) * quantity)} / day`
              : `${money(item.price)} / day`}</p>
          </div>
          <input
            aria-label={item.name + ' quantity'}
            className="max-w-24"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            value={quantity || ''}
            disabled={!lines}
            onChange={event => {
              if (!lines) return;
              const nextQuantity = Math.max(0, Math.trunc(Number(event.target.value) || 0));
              const next = lines.filter(line => line.item_id !== item.id);
              if (nextQuantity) next.push({item_id: item.id, quantity: nextQuantity});
              onItemsChange(next);
            }}
          />
        </div>;
      })}
    </div>
  </fieldset>;
}

const prices = new Intl.NumberFormat('en-LK', {maximumFractionDigits: 2});
const money = (n: any) => 'Rs. ' + prices.format(Number(n || 0));
const icons:Record<string,string>={'Tents':'⛺','Sleeping Bags':'🛏','Cooking Gear':'🍳','Lighting':'🔦','Backpacks':'🎒','Furniture':'🪑','Accessories':'🧭'};
const DAY_MS = 86_400_000;
const today = () => new Date(Date.now() + 19_800_000).toISOString().slice(0, 10);
const nextDate = (date: string) => new Date(Date.parse(date) + DAY_MS).toISOString().slice(0, 10);
type RentalDates = [pickup: string, returnDate: string];
type RentalDateSelection = { dates: RentalDates; selected: [pickup: boolean, returnDate: boolean] };

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function validRentalDates(pickup: unknown, returnDate: unknown, currentDay: string) {
  return isCalendarDate(pickup) && isCalendarDate(returnDate) &&
    pickup >= currentDay && returnDate > pickup &&
    Date.parse(returnDate) - Date.parse(pickup) <= 90 * DAY_MS;
}

function restoreRentalDates(saved: unknown, currentDay: string): RentalDates {
  if (Array.isArray(saved) && validRentalDates(saved[0], saved[1], currentDay)) {
    return [saved[0], saved[1]];
  }
  return [currentDay, nextDate(currentDay)];
}

function restoreRentalDateSelection(saved: unknown, currentDay: string, confirmation: string | null = null): RentalDateSelection {
  const dates = restoreRentalDates(saved, currentDay);
  const confirmed = Array.isArray(saved) && validRentalDates(saved[0], saved[1], currentDay) &&
    confirmation === dates.join('/');
  return {dates, selected: [confirmed, confirmed]};
}
function Field({name,value,onChange,type='text',required=false}:{name:string,value:any,onChange:(v:any)=>void,type?:string,required?:boolean}){return <label>{name}{type==='textarea'?<textarea value={value??''} required={required} onChange={e=>onChange(e.target.value)}/>:<input type={type} required={required} checked={type==='checkbox'?!!value:undefined} value={type==='checkbox'?undefined:value??''} onChange={e=>onChange(type==='checkbox'?e.target.checked:type==='number'?Number(e.target.value):e.target.value)}/>}</label>}
function CartQuantityInput({quantity, onQuantityChange}: {
  quantity: number;
  onQuantityChange: (quantity: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return <input
    aria-label="Quantity"
    type="number"
    inputMode="numeric"
    min="1"
    max="100"
    step="1"
    value={draft ?? quantity}
    onChange={event => {
      const input = event.currentTarget;
      setDraft(input.value);
      const next = input.valueAsNumber;
      if (Number.isInteger(next) && next >= 1 && next <= 100 && next !== quantity) {
        onQuantityChange(next);
      }
    }}
    onBlur={() => setDraft(null)}
  />;
}

function CartIcon({size}: {size: number}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width={size} height={size} aria-hidden="true">
      <path d="M3 3h2l3 12h11l3-9H6M9 21h.01M18 21h.01" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
const Photo = memo(function Photo({src,name,category,grid,priority}:{src?:string,name:string,category?:string,grid?:boolean,priority?:boolean}){return src?<GearImage className="photo" src={src} alt={name} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} sizes={grid ? '(max-width: 700px) 45vw, (max-width: 1100px) 32vw, 320px' : '(max-width: 640px) 85vw, (max-width: 1100px) 48vw, 420px'}/>:<div className="placeholder" role="img" aria-label={name}><GearIcon category={category}/><span className="placeholder-label">{category||'Outdoor gear'} / image pending</span></div>});
export default function Site({path, children, product, initialCatalog = [], initialPackages = []}:{path:string; children?: React.ReactNode; product?: any; initialCatalog?: any[]; initialPackages?: any[]}){const page=path.split('/')[0];const [data,D]=useState<any>({settings:defaults,catalog:initialCatalog,packages:initialPackages,categories:[],guides:[],demo:false,loading:true});const [token,T]=useState('');const [user,U]=useState<any>(null);const [account,A]=useState<any>(null);const [admin,AD]=useState<any>(null);const [cart,C]=useState<any[]>([]);const [loaded,L]=useState(false);const [notice,N]=useState('');const [query,Q]=useState('');const [cat,K]=useState('');const [sort,S]=useState('newest');const [details,F]=useState<any>({name:'',phone:'',nic:'',address:'',notes:'',delivery:false,website:'',email:'',subject:'',message:'',contact:''});const [confirmation,CF]=useState<any>(null);const [mode,M]=useState('login');const [password,PW]=useState('');const [section,SEC]=useState('Overview');const [edit,E]=useState<any>(null);const [detail,DT]=useState<any>(null);const [busy,B]=useState(false);const [mobileMenuOpen,setMobileMenuOpen]=useState(false);
const [auth, setAuth] = useState<import('@supabase/supabase-js').SupabaseClient | null>(null);
const [googleSignInEnabled, setGoogleSignInEnabled] = useState(false);
useEffect(() => {
  if (!authUrl || !authKey || !authConfigured || !['account', 'login', 'admin'].includes(page)) return;
  // Match the available sign-in methods to this project's public Auth settings.
  const controller = new AbortController();
  fetch(authUrl + '/auth/v1/settings', {
    headers: {apikey: authKey},
    signal: controller.signal,
  }).then(response => response.ok ? response.json() : null)
    .then(settings => {
      if (!controller.signal.aborted) setGoogleSignInEnabled(settings?.external?.google === true);
    }).catch(() => { /* Keep email sign-in available if provider discovery fails. */ });
  return () => controller.abort();
}, [page]);
const [filtersOpen, showFilters] = useState(false);
const [onlyAvailable, setOnlyAvailable] = useState(false);
const [requestedUnits, setRequestedUnits] = useState(1);
const [currentDay, setCurrentDay] = useState(today);
const [rentalDateSelection, setRentalDateSelection] = useState(() => restoreRentalDateSelection(null, currentDay));
const [pickup, ret] = rentalDateSelection.dates;
const rentalDateDialog = useRef<HTMLDialogElement>(null);
const s=data.settings;const days=Math.max(1,Math.round((Date.parse(ret)-Date.parse(pickup))/DAY_MS)||1);const set=(k:string,v:any)=>F((x:any)=>({...x,[k]:v}));
async function api(action:string,body?:any,t=token){const res=await fetch('/api/'+action,{method:body===undefined?'GET':'POST',headers:{...(t?{Authorization:'Bearer '+t}:{}),...(body instanceof FormData?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:body instanceof FormData?body:JSON.stringify(body)})});const j=await res.json();if(!res.ok)throw Object.assign(Error(j.error||'Request failed'),{status:res.status});return j}
async function run(fn:()=>Promise<any>){if(busy)return;B(true);N('');try{await fn()}catch(e:any){N(e.message)}finally{B(false)}}
useEffect(()=>{const filters = new URLSearchParams(location.search); K(filters.get('category')||''); if (page === 'rent') Q(filters.get('q') || '');try{const lines=JSON.parse(localStorage.getItem('cl-cart')||'[]'); if(Array.isArray(lines)) C(lines.filter(line=>typeof line?.id==='string' && ['item','package'].includes(line.kind) && Number.isInteger(line.quantity) && line.quantity>0));}catch{}L(true);},[]);
const [catalogueAttempt, retryCatalogue] = useState(0);
useEffect(() => {
  if (!authConfigured || !authUrl || !authKey) return;
  const url = authUrl, key = authKey;
  const sessionKey = 'sb-' + new URL(url).hostname.split('.')[0] + '-auth-token';
  let active = true, started = false;
  let unsubscribe: (() => void) | undefined;
  async function connect() {
    if (started) return;
    started = true;
    try {
      const {createClient} = await import('@supabase/supabase-js');
      if (!active) return;
      const client = createClient(url, key);
      setAuth(client);
      const {data:{subscription}} = client.auth.onAuthStateChange((event, session) => {
        T(session?.access_token || '');
        U(session?.user || null);
        if (event === 'PASSWORD_RECOVERY') M('update');
      });
      unsubscribe = () => subscription.unsubscribe();
    } catch {
      if (active) N('Could not load sign-in. Refresh the page to retry.');
    }
  }
  // Skip the SDK for guests, but pick up an existing session or a sign-in from another tab.
  const sync = () => {
    try { if (localStorage.getItem(sessionKey)) void connect(); } catch {}
  };
  if (['admin','account','login'].includes(page) || location.hash.includes('access_token=') ||
      new URLSearchParams(location.search).has('code')) void connect();
  else sync();
  window.addEventListener('storage', sync);
  return () => { active = false; window.removeEventListener('storage', sync); unsubscribe?.(); };
}, [page]);
useEffect(() => {
  let day = today();
  let saved: unknown;
  let confirmation: string | null = null;
  try {
    saved = JSON.parse(localStorage.getItem('cl-dates') ?? 'null');
    confirmation = sessionStorage.getItem('cl-dates-confirmed');
  } catch {
    saved = null;
  }
  setCurrentDay(day);
  setRentalDateSelection(restoreRentalDateSelection(saved, day, confirmation));

  function refreshDay() {
    const next = today();
    if (next === day) return;
    day = next;
    setCurrentDay(next);
    setRentalDateSelection(selection => selection.dates[0] < next
      ? restoreRentalDateSelection(null, next)
      : selection);
  }

  const timer = window.setInterval(refreshDay, 60_000);
  window.addEventListener('focus', refreshDay);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener('focus', refreshDay);
  };
}, []);
useEffect(() => {
  let active = true;
  if (catalogueAttempt > 0) D((previous: any) => ({...previous, loading: true, unavailable: false}));
  api('public').then(result => {
    if (active) D({...result, loading: false, unavailable: false});
  }).catch(() => {
    if (active) D((previous: any) => ({...previous, loading: false, unavailable: true}));
  });
  return () => { active = false; };
}, [catalogueAttempt]);
const [authError, setAuthError] = useState('');
const [passwordConfirmation, setPasswordConfirmation] = useState('');
const [passwordVisible, setPasswordVisible] = useState(false);
const [signupError, setSignupError] = useState<'phone' | 'confirmPassword' | null>(null);
const [emailRateLimited, setEmailRateLimited] = useState(false);
useEffect(() => {
  const url = new URL(location.href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  const error = fragment.get('error') ?? url.searchParams.get('error');
  if (!error) return;
  setAuthError(error === 'access_denied'
    ? 'Sign-in was declined or cancelled. Try again or sign in with email.'
    : 'The sign-in link could not be completed. Try signing in again.');
  for (const key of ['error', 'error_code', 'error_description']) url.searchParams.delete(key);
  if (fragment.has('error')) url.hash = '';
  history.replaceState(history.state, '', url);
}, []);
useEffect(()=>{if(loaded) try { localStorage.setItem('cl-cart',JSON.stringify(cart)); } catch {}},[cart,loaded]);
useEffect(()=>{if(!token){A(null);AD(null);return}api('account',undefined,token).then(x=>{A(x);if(x.profile)F((v:any)=>({...v,...x.profile}))}).catch(e=>N(e.message));if(page==='admin')api('admin',undefined,token).then(AD).catch(e=>N(e.message))},[token,page]);
const categories = new Map<string, string>();
for (const {name} of data.categories) categories.set(categoryKey(name), name);
for (const item of data.catalog) {
  const key = categoryKey(item.category);
  if (key && !categories.has(key)) categories.set(key, item.category.trim());
}
const cartPage = page === 'cart' || page === 'checkout';
const get=(c:any)=>(c.kind==='item'?data.catalog:data.packages).find((p:any)=>p.id===c.id);const total=cart.reduce((n,c)=>n+Number(get(c)?.price||0)*c.quantity*days,0);const payable=total+(details.delivery?Number(s.delivery_charge || 0):0)+(s.deposit_enabled?Number(s.deposit):0);
const [availability, setAvailability] = useState<{key:string, stock:Record<string,number>} | null>(null);
const [refreshStock, reloadStock] = useState(0);
const featuredSection = useRef<HTMLElement>(null);
const [stockNeeded, setStockNeeded] = useState(page !== '');
useEffect(() => {
  // Fetch the listing immediately, but only look up stock as the visitor approaches it.
  const section = featuredSection.current;
  if (stockNeeded) return;
  if (!section || !('IntersectionObserver' in window)) {
    setStockNeeded(true);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) setStockNeeded(true);
  }, {rootMargin: '240px 0px'});
  observer.observe(section);
  return () => observer.disconnect();
}, [stockNeeded]);
const [stockError, setStockError] = useState('');
const dateKey = pickup + '/' + ret;
const validDates = validRentalDates(pickup, ret, currentDay);
const datesReady = validDates && rentalDateSelection.selected.every(Boolean);
useEffect(() => {
  if (!loaded) return;
  try {
    localStorage.setItem('cl-dates', JSON.stringify([pickup, ret]));
    if (datesReady) sessionStorage.setItem('cl-dates-confirmed', dateKey);
    else sessionStorage.removeItem('cl-dates-confirmed');
  } catch {}
}, [loaded, pickup, ret, dateKey, datesReady]);
const dateGuidance = validDates
  ? 'Select a pickup and return date.'
  : !isCalendarDate(pickup) || !isCalendarDate(ret)
    ? 'Enter a pickup date and a return date.'
    : pickup < currentDay
      ? 'Choose a pickup date of today or later.'
      : ret <= pickup
        ? 'Choose a return date after the pickup date.'
        : 'Choose a rental period of 90 days or less.';
useEffect(() => {
  let active = true;
  setAvailability(null);
  setStockError('');
  if (!stockNeeded || !loaded || !validDates || data.loading || data.demo || data.unavailable) return;
  api('availability?pickup='+pickup+'&return='+ret).then(stock => {
    if (active) setAvailability({key:dateKey,stock});
  }).catch(() => { if (active) setStockError('Availability could not be loaded.'); });
  return () => { active = false; };
}, [dateKey, loaded, data, validDates, refreshStock, stockNeeded]);
const stock = validDates && availability?.key === dateKey ? availability.stock : null;
function limit(id:string, kind:string, others:any[] = []) {
  if (!stock) return 0;
  // Most visitors have an empty cart. Avoid copying every stock entry for every card.
  if (!others.length && kind === 'item') return Math.floor(stock[id] ?? 0);
  const remaining = others.length ? {...stock} : stock;
  for (const other of others) for (const component of requirements(other.id,other.kind,data.packages)) {
    remaining[component.item_id] = Math.max(0,(remaining[component.item_id] ?? 0) - component.quantity*other.quantity);
  }
  const components = requirements(id,kind,data.packages);
  if (kind === 'package' && components.some(line =>
    !data.catalog.some((item: any) => item.id === line.item_id)
  )) return 0;
  return availableUnits(components,remaining);
}
const showCartBar = page === 'rent' || page === 'packages';
const unitCount = cart.reduce((count, line) => count + line.quantity, 0);
const accountName = [
  account?.profile?.id === user?.id ? account?.profile?.name : null,
  user?.user_metadata?.given_name,
  user?.user_metadata?.full_name,
  user?.user_metadata?.name,
].find(value => typeof value === 'string' && value.trim())?.trim().split(/\s+/, 1)[0];
const accountLabel = user ? accountName || 'My Account' : 'Login';
const cartFits = datesReady && !!stock && cart.every(c => get(c) && c.quantity <= limit(c.id,c.kind,cart.filter(other=>other!==c)));
function cartQuantityControl(product: {id: string, name: string}, kind: string, full = false) {
  const matches = (line: {id: string, kind: string}) => line.id === product.id && line.kind === kind;
  const quantity = cart.find(matches)?.quantity ?? 0;
  const maximum = Math.min(100, limit(product.id, kind, cart.filter(line => !matches(line))));
  const units = full && !quantity ? Math.min(requestedUnits, Math.max(1, maximum)) : 1;
  const atLimit = (datesReady || !!stock) && quantity >= maximum;
  const datePopup = datesReady ? undefined : 'dialog';

  function increment() {
    if (!datesReady) {
      rentalDateDialog.current?.showModal();
      return;
    }
    if (atLimit) return;
    C(previous => {
      const existing = previous.find(matches);
      if (!existing) return [...previous, {id: product.id, kind, quantity: units}];
      if (existing.quantity >= maximum) return previous;
      return previous.map(line => line === existing ? {...line, quantity: line.quantity + 1} : line);
    });
    if (!quantity && !showCartBar) N('Added to your cart.');
  }

  function decrement() {
    C(previous => {
      const existing = previous.find(matches);
      if (!existing) return previous;
      if (existing.quantity <= 1) return previous.filter(line => line !== existing);
      return previous.map(line => line === existing ? {...line, quantity: line.quantity - 1} : line);
    });
  }

  if (quantity > 0) return (
    <div className="cart-quantity" role="group" aria-label={`Cart quantity for ${product.name}`}>
      <button type="button" aria-label={`Decrease quantity of ${product.name}`} onClick={decrement}>−</button>
      <output aria-live="polite" aria-label="Quantity in cart">{quantity}</output>
      <button
        type="button"
        aria-label={`Increase quantity of ${product.name}`}
        aria-haspopup={datePopup}
        title={!datesReady ? 'Choose rental dates' : atLimit ? 'Quantity limit reached' : 'Add one'}
        disabled={atLimit}
        onClick={increment}
      >+</button>
    </div>
  );

  return (
    <button
      type="button"
      className={full ? "btn gold product-add" : "btn gold cart-add-button"}
      data-needs-dates={!datesReady}
      aria-label={atLimit && stock ? "Unavailable for these dates" : datesReady ? "Add to cart" : "Choose rental dates"}
      title={atLimit && stock ? 'Unavailable for these dates' : datesReady ? 'Add to cart' : 'Choose rental dates'}
      aria-haspopup={datePopup}
      disabled={atLimit}
      onClick={increment}
    >
      <CartIcon size={19} />{full && (atLimit && stock ? "Unavailable for these dates" : datesReady ? "Add to cart" : "Choose dates")}
    </button>
  );
}
const wa=(text='')=>`https://wa.me/${s.whatsapp}?text=${encodeURIComponent(text)}`;const link=(href:string,text:string,cls='btn')=><a href={href} className={cls}>{text}</a>;
function confirmRentalDates() {
  if (!validDates) return;
  setRentalDateSelection(selection => ({...selection, selected: [true, true]}));
  rentalDateDialog.current?.close();
}
function dates(compact = false){
  function updateDate(index: 0 | 1, value: string) {
    setRentalDateSelection(selection => {
      const dates: RentalDates = [...selection.dates];
      const selected: RentalDateSelection['selected'] = [...selection.selected];
      dates[index] = value;
      selected[index] = isCalendarDate(value);
      return {dates, selected};
    });
  }
  return <div className="rental-date-fields">
    <label>Pickup date<input type="date" min={currentDay} value={pickup}
      onInput={event => updateDate(0, event.currentTarget.value)}
      onChange={event => updateDate(0, event.currentTarget.value)}/></label>
    <label>Return date<input type="date" min={nextDate(pickup >= currentDay && isCalendarDate(pickup) ? pickup : currentDay)} value={ret}
      onInput={event => updateDate(1, event.currentTarget.value)}
      onChange={event => updateDate(1, event.currentTarget.value)}/></label>
    {validDates && <span className="rental-date-duration">{days} rental {days === 1 ? 'day' : 'days'}</span>}
    {compact && !datesReady && validDates ? <button type="button" className="date-confirm" onClick={confirmRentalDates}>Use these dates</button> : <p className="rental-date-guidance" data-invalid={!validDates} aria-live="polite">{!datesReady && dateGuidance}</p>}
  </div>
}



function packageContents(bundle: {id: string; price: number}, preview = false) {
  const quantities = new Map<string, number>();
  for (const line of requirements(bundle.id, 'package', data.packages)) {
    quantities.set(line.item_id, (quantities.get(line.item_id) ?? 0) + line.quantity);
  }
  const contents = Array.from(quantities, ([id, quantity]) => ({
    id, quantity, gear: data.catalog.find((item: {id: string}) => item.id === id),
  }));
  const complete = contents.length > 0 && contents.every(line => line.gear);
  const savings = complete
    ? contents.reduce((sum, line) => sum + Number(line.gear.price) * line.quantity, 0) - bundle.price
    : 0;
  const visible = preview ? contents.slice(0, 3) : contents;
  const remaining = contents.length - visible.length;

  return <div className="gear-package-info">
    {contents.length > 0 && <>
      <p className="package-contents-heading">Included gear</p>
      <ul className="package-contents-list">
        {visible.map(line => <li key={line.id}>
          <span>{line.quantity} ×</span>
          {line.gear ? <a href={rentalPath(line.gear)}>{line.gear.name}</a> : <span>Unavailable gear</span>}
        </li>)}
      </ul>
      {remaining > 0 && <p className="muted">+{remaining} more in Details</p>}
    </>}
    {!complete && <p>Package unavailable. Check back for updates to the included gear.</p>}
    {savings > 0 && <p className="muted">Save {money(savings)} / day compared with separate rentals</p>}
  </div>;
}

function availabilityLabel(id: string, kind: string) {
  const remaining = stock ? limit(id, kind, cart) : 0;
  const message = data.demo ? 'Preview only' : stockError || data.unavailable ? 'Stock unknown'
    : !validDates ? 'Check dates' : !stock ? 'Checking…'
    : remaining ? remaining + ' available' : limit(id,kind) ? 'All in cart' : 'Unavailable';
  return <span className="stock-note" data-ready={!!stock && remaining > 0}>{message}</span>;
}

function cataloguePage() {
  const normalizedQuery = query.trim().toLowerCase();
  const selectedCategory = categoryKey(cat);
  const items = data.catalog
    .filter(
      (p: any) =>
        (!onlyAvailable || !stock || limit(p.id,"item",cart) > 0) &&
        (!cat || categoryKey(p.category) === selectedCategory) &&
        (!normalizedQuery || p.name.toLowerCase().includes(normalizedQuery))
    )
    .sort((a: any, b: any) =>
      sort === 'low'
        ? a.price - b.price
        : sort === 'high'
          ? b.price - a.price
          : sort === 'popular'
            ? Number(b.featured) - Number(a.featured)
            : String(b.created_at || '').localeCompare(
                String(a.created_at || '')
              )
    );
  const activeFilters = onlyAvailable || sort !== 'newest';
  function resetFilters() {
    K(''); Q(''); S('newest'); setOnlyAvailable(false);
  }
  return <main className="catalogue">
    <div className="shop-title">
      <h1>Rent tents and camping gear in Kandy</h1>
      <a href="/packages">Compare packages ↗</a>
    </div>
    <div className="shop-tools">
      {dates(true)}
      <div className="gear-search">
        <input type="search" aria-label="Search gear" placeholder="Search tents, stoves, bags…" value={query} onChange={e=>Q(e.target.value)}/>
        <button className="btn shop-filter" aria-expanded={filtersOpen} aria-controls="gear-filters" onClick={()=>showFilters(!filtersOpen)}>Filters{activeFilters ? ' •' : ''}</button>
      </div>
    </div>
    <div id="gear-filters" hidden={!filtersOpen}>
      <div className="filter-options">
        <select aria-label="Sort gear" value={sort} onChange={e=>S(e.target.value)}>
          <option value="newest">Newest</option><option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option><option value="popular">Featured first</option>
        </select>
        <label><input type="checkbox" checked={onlyAvailable} disabled={!stock} onChange={e=>setOnlyAvailable(e.target.checked)}/>Available only</label>
        <button onClick={resetFilters}>Reset all</button>
      </div>
    </div>
    <div className="category-strip" role="group" aria-label="Gear category">
      <button aria-pressed={!cat} onClick={()=>K('')}>All gear</button>
      {Array.from(categories, ([key,name])=><button key={key} aria-pressed={selectedCategory===key} onClick={()=>K(key)}>{name}</button>)}
    </div>
    {onlyAvailable && !stock && <p role="status">Showing all matches until availability is confirmed.</p>}
    {!items.length && !data.loading && !data.unavailable ?
      <div className="shop-empty"><h2>No matching gear</h2><button className="btn" onClick={resetFilters}>Clear filters</button></div>
      : cards(items,'item',true)}
  </main>;
}

function productPage() {
  const isPackage = page === 'packages';
  const kind = isPackage ? 'package' : 'item';
  const listing = isPackage ? '/packages' : '/rent';
  const collection = isPackage ? data.packages : data.catalog;
  const item = collection.find((p:any) => p.id === product.id) || product;
  const inCart = cart.find(line => line.kind === kind && line.id === item.id)?.quantity || 0;
  const available = stock ? Math.min(100, limit(item.id, kind, cart)) : 0;
  const count = inCart || Math.min(requestedUnits,Math.max(1,available));
  const related = collection.filter((p:any) => p.id !== item.id);
  if (!isPackage) related.sort((a:any,b:any)=>Number(b.category===item.category)-Number(a.category===item.category));
  const photos = isPackage ? [item.image, ...(item.items ?? []).map((line: PackageLine) =>
    data.catalog.find((gear:any) => gear.id === line.item_id)?.images?.[0]
  )] : item.images || [];
  return <main className="gear-detail">
    <div className="detail-navigation">
      <a className="gear-back" href={listing} onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !document.referrer || history.length < 2) return;
        const previous = new URL(document.referrer);
        if (previous.origin === location.origin && (['/', listing, listing + '/'].includes(previous.pathname) || previous.pathname.startsWith('/packages/'))) {
          event.preventDefault();
          history.back();
        }
      }}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 12H4m7-7-7 7 7 7"/>
        </svg>
        Back
      </a>
      <nav aria-label="Breadcrumb"><a href="/">Camping Lodge</a> / <a href={listing}>{isPackage ? 'Packages' : 'Rent gear'}</a> / {isPackage ? item.name : item.category}</nav>
    </div>
    <div className="detail-layout">
      <ProductGallery key={item.id} name={item.name} images={photos} fallback={<Photo name={item.name} category={item.category}/>}/>
      <section className="detail-info">
        <div className="row space"><span className="eyebrow">Kandy · {isPackage ? 'Camping package' : item.category}</span>{availabilityLabel(item.id,kind)}</div>
        <h1>{item.name}</h1>
        <p className="daily-rate">{money(item.price)} <small>per day</small></p>
        {item.description && <p>{item.description}</p>}
        {isPackage && packageContents(item)}
        <div className="rental-panel">
          {dates(true)}
          {!inCart && <div className="row space"><span>Quantity</span>
            <div className="unit-picker">
              <button aria-label="Decrease rental quantity" disabled={count<=1} onClick={()=>setRequestedUnits(count-1)}>−</button>
              <output>{count}</output>
              <button aria-label="Increase rental quantity" disabled={count>=available} onClick={()=>setRequestedUnits(count+1)}>+</button>
            </div>
          </div>}
          {validDates && <div className="row space" aria-live="polite"><span>Rental total · {count} × {days} {days===1?'day':'days'}</span><strong>{money(item.price*days*count)}</strong></div>}
          {inCart ? <div className="row space"><span>In your cart</span>{cartQuantityControl(item,kind,true)}</div>
            : cartQuantityControl(item,kind,true)}
          {inCart && stock && inCart>limit(item.id,kind,cart.filter(l=>l.kind!==kind||l.id!==item.id)) ? <p role="alert">Reduce the quantity or change your dates.</p> : null}
          <small>Pickup in Kandy · Subject to confirmation</small>
        </div>
        <section className="spec-sheet"><h2>Specifications</h2>
          <dl><dt>Category</dt><dd>{isPackage ? 'Camping package' : item.category}</dd><dt>Rental period</dt><dd>1–90 days</dd></dl>
          {item.specs && <p className="whitespace-pre-line">{item.specs}</p>}
          <a href={wa('Hello! Could you tell me more about '+item.name+'?')}>Ask about this {isPackage ? 'package' : 'item'} ↗</a>
        </section>
      </section>
    </div>
    {!!related.length && <section className="related-gear"><h2>{isPackage ? 'Related packages' : 'Related camping gear'}</h2>{cards(related.slice(0,4),kind,true)}</section>}
  </main>;
}

function cards(
  items: any[],
  kind = 'item',
  gridMode = false
) {
  const packageList = kind === 'package' && gridMode;
  if (data.loading && !items.length) return <GearSkeleton/>;
  return (
    <div
      className={`gear-carousel-shell ${
        packageList ? 'package-list-mode' : gridMode ? 'rent-grid-mode' : 'gear-swipe-mode'
      }`}
    >
      {!gridMode && (
        <div className="gear-swipe-hint" aria-hidden="true">
          <span>SWIPE TO EXPLORE</span>
          <span>→</span>
        </div>
      )}

      <div
        className="gridcards gear-grid"
        role="region"
        aria-label={
          kind === 'package'
            ? 'Camping packages'
            : 'Camping gear products'
        }
        tabIndex={gridMode ? undefined : 0}
      >
        {items.map((p, index) => {
          const href = rentalPath(p, kind === 'package' ? 'packages' : 'rent');
          const isFavorite = account?.favorites?.some((favorite: {item_id: string}) => favorite.item_id === p.id) ?? false;

          return <article
              key={p.id}
              className={`paper stack gear-card ${
                kind === 'package'
                  ? 'gear-card--package'
                  : 'gear-card--item'
              }`}
            >
              <div className="gear-card-media">
                <GearCover images={p.images || []} name={p.name}>
                <a className="gear-photo-link" href={href} aria-label={'View ' + p.name} />
                <Photo
                  src={p.images?.[0] || p.image}
                  grid={gridMode}
                  priority={gridMode && !product && index < 2}
                  name={p.name}
                  category={p.category}
                />
                </GearCover>
                {kind === 'item' && user && (
                  <button
                    type="button"
                    className="gear-favorite"
                    aria-label="Favorite"
                    aria-pressed={isFavorite}
                    title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                    onClick={() => run(async () => {
                      await api('favorite', {id: p.id, remove: isFavorite});
                      A(await api('account'));
                    })}
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 20.5 4.6 13.1a4.7 4.7 0 0 1 6.6-6.7l.8.8.8-.8a4.7 4.7 0 0 1 6.6 6.7Z" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="row space gear-card-meta">
                <span className="badge">
                  {p.category ? categories.get(categoryKey(p.category)) || p.category : 'Bundle'}
                </span>

                {availabilityLabel(p.id,kind)}
              </div>

              <h3 className="gear-card-title">
                <a href={href}>{p.name}</a>
              </h3>

              <div className="price">
                {money(p.price)}
                <small className="muted"> / day</small>
              </div>

              {kind === 'package' && packageContents(p, true)}

              <div className="row gear-card-actions">
                <a className="btn outline gear-details-button" href={href}>Details</a>
                {cartQuantityControl(p, kind)}
              </div>
          </article>;
        })}
      </div>
    </div>
  );
}



function formField(k:string,label:string,type='text',required=true){return <Field name={label} type={type} required={required} value={details[k]} onChange={v=>set(k,v)}/>}
function contactInfo(){return <VisitSection s={s} wa={wa}/>}
async function startGoogleSignIn() {
  if (!auth || !googleSignInEnabled) return;
  setAuthError('');
  await run(async () => {
    const { data, error } = await auth.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: new URL('/account', location.origin).href,
        queryParams: {prompt: 'select_account'},
        skipBrowserRedirect: true,
      },
    });
    if (error || !data.url) {
      setAuthError('Google sign-in could not start. Try again or sign in with email.');
      return;
    }
    location.assign(data.url);
  });
}
function checkout() {
  if (confirmation) return <div className="paper stack" role="status"><h2>Order CL-{confirmation.number} saved</h2><p>Pending confirmation · {money(confirmation.total)}</p><p>Send your order on WhatsApp to request confirmation. {confirmation.hold_until && 'Gear is held until '+new Date(confirmation.hold_until).toLocaleTimeString('en-LK',{timeZone:'Asia/Colombo'})+' (Sri Lanka time).'}</p>{link(confirmation.url,'Open WhatsApp','btn gold')}</div>;
  if (!loaded || data.loading) return <GearSkeleton/>;
  if (data.unavailable) return null;
  if (!cart.length) return <main className="shop-empty">
    <h1>Your cart is empty</h1><a href="/rent" className="btn gold">Browse rental gear →</a>
  </main>;
  const blocked = cartFits ? '' : !datesReady?'Choose or confirm valid rental dates to continue.':stock?(cart.some(c=>!get(c))?'Remove items that are no longer listed.':'Some quantities exceed available stock. Reduce quantities or change dates.'):data.demo?'Booking is unavailable in preview mode.':data.unavailable?'Retry the catalogue to check availability.':stockError?'Retry the stock check to continue.':'Waiting for availability.';
  return <RentalCheckout
    customer={details} update={set} busy={busy} submit={submitBooking} blocked={blocked} error={notice}
    extended={data.checkoutCustomerDetails === true} money={money}
    pickup={pickup} end={ret} dates={dates(true)} days={days}
    total={total} payable={payable} deliveryFee={Number(s.delivery_charge || 0)}
    deposit={s.deposit_enabled ? Number(s.deposit) : 0}
    address={s.address || defaults.address} map={s.map_url || s.map || defaults.map}
    lines={cart.map(line=>{
      const item=get(line);
      return {
        key:line.kind+':'+line.id, name:item?.name || 'Unavailable item', missing:!item,
        image:item?.images?.[0] || item?.image, price:Number(item?.price || 0),
        quantity:line.quantity,
        limit:stock && item ? limit(line.id,line.kind,cart.filter(other=>other!==line)) : null,
        remove:()=>C(cart.filter(other=>other!==line)),
        quantityInput:<CartQuantityInput quantity={line.quantity}
          onQuantityChange={quantity=>C(previous=>previous.map(other=>
            other.kind===line.kind && other.id===line.id ? {...other,quantity} : other))}/>
      };
    })}
  />;
}
async function submitBooking() {
  if (!datesReady) {
    rentalDateDialog.current?.showModal();
    return;
  }
  if (busy || !cartFits || !cart.length) return;
  const chat = window.open('', '_blank');
  if (chat) {
    chat.opener = null;
    chat.document.title = 'Preparing WhatsApp';
    chat.document.body.textContent = 'Saving your rental request…';
  }
  await run(async () => {
    let result;
    try {
      const { name, phone, nic, email, delivery, address, notes } = details;
      result = await api('checkout', {
        name, phone, delivery, address, notes, pickup, return_date: ret, cart,
        ...(data.checkoutCustomerDetails === true && { nic, email }),
      });
    } catch (error) {
      chat?.close();
      if (error instanceof Error && 'status' in error && error.status === 409) retryCatalogue(attempt => attempt + 1);
      reloadStock(attempt => attempt + 1);
      throw error;
    }
    CF(result);
    F((previous: any) => ({ ...previous, nic: '', email: '' }));
    C([]);
    if (chat && !chat.closed) chat.location.replace(result.url);
  });
}
function login() {
  const registering = mode === 'register';
  const resetting = mode === 'reset';
  const updating = mode === 'update';
  const signingIn = mode === 'login';
  const title = registering ? 'Create an account' : resetting ? 'Reset your password' : updating ? 'Set a new password' : 'Welcome back';
  const submitLabel = registering ? 'Create account' : resetting ? 'Send reset link' : updating ? 'Save password' : 'Sign in';

  const changeMode = (nextMode: string) => {
    if (nextMode === mode) return;
    M(nextMode);
    PW('');
    setPasswordConfirmation('');
    setPasswordVisible(false);
    setSignupError(null);
    setEmailRateLimited(false);
    N('');
    setAuthError('');
  };

  return <section className={authStyles.panel} aria-labelledby="auth-heading">
    <div className={authStyles.header}>
      {!updating && <div className={authStyles.switcher} role="group" aria-label="Account form">
        <button type="button" aria-pressed={registering} disabled={busy} onClick={() => changeMode('register')}>Sign up</button>
        <button type="button" aria-pressed={signingIn || resetting} disabled={busy} onClick={() => changeMode('login')}>Sign in</button>
      </div>}
      <a className={authStyles.close} href="/" aria-label="Back to home">
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>
      </a>
    </div>

    <h1 id="auth-heading">{title}</h1>
    <p className={authStyles.help}>{registering ? 'Save your contact details and view your rental history.' : resetting ? 'Enter the email address you use to sign in.' : updating ? 'Choose a new password for your account.' : 'Sign in to manage your rentals and saved gear.'}</p>
    <form className={authStyles.form} onSubmit={event => {
      event.preventDefault();
      if (!auth) return;
      setEmailRateLimited(false);
      const contactPhone = registering ? normalizeContactPhone(details.phone) : null;
      if (registering && (!contactPhone || password !== passwordConfirmation)) {
        const field = contactPhone ? 'confirmPassword' : 'phone';
        setSignupError(field);
        (event.currentTarget.elements.namedItem(field) as HTMLInputElement | null)?.focus();
        return;
      }
      run(async () => {
        const redirectTo = location.origin + '/account';
        const email = details.email;
        const handleEmailError = (error: {code?: string; status?: number} | null) => {
          if (!error) return false;
          if (error.code === 'over_email_send_rate_limit' || error.status === 429) {
            setEmailRateLimited(true);
            return true;
          }
          throw error;
        };
        if (registering) {
          const {data, error} = await auth.auth.signUp({email, password, options: {
            emailRedirectTo: redirectTo,
            data: {contact_phone: contactPhone},
          }});
          if (handleEmailError(error)) return;
          if (data.session) location.href = '/account';
          else N('Check your email to confirm your account.');
          return;
        }
        if (resetting) {
          const {error} = await auth.auth.resetPasswordForEmail(email, {redirectTo});
          if (!handleEmailError(error)) N('If an account uses this email address, check your inbox for a reset link.');
          return;
        }
        const result = updating ? await auth.auth.updateUser({password})
          : await auth.auth.signInWithPassword({email, password});
        if (result.error) throw result.error;
        location.href = page === 'admin' ? '/admin' : '/account';
      });
    }}>
      {!updating && <label>Email address
        <input name="email" type="email" placeholder="you@example.com" autoComplete="email" required value={details.email} onChange={event => set('email', event.target.value)}/>
      </label>}
      {registering && <label>Contact number
        <input name="phone" type="tel" autoComplete="tel" placeholder="077 123 4567 or +94 77 123 4567" maxLength={24} required
          aria-invalid={signupError === 'phone'} aria-describedby={signupError === 'phone' ? 'signup-phone-error' : undefined}
          value={details.phone} onChange={event => {set('phone', event.target.value); setSignupError(null);}}/>
        {signupError === 'phone' && <span className={authStyles.error} id="signup-phone-error" role="alert">Enter a valid contact number.</span>}
      </label>}
      {!resetting && <>
        <div className={authStyles.passwordField}>
          <label htmlFor="auth-password">{updating ? 'New password' : 'Password'}</label>
          <button className={authStyles.passwordToggle} type="button" aria-controls={registering ? 'auth-password auth-confirm-password' : 'auth-password'} onClick={() => setPasswordVisible(visible => !visible)}>
            {passwordVisible ? 'Hide password' : 'Show password'}
          </button>
          <input id="auth-password" name="password" type={passwordVisible ? 'text' : 'password'}
            autoComplete={signingIn ? 'current-password' : 'new-password'} required minLength={registering ? 8 : undefined}
            aria-describedby={registering ? 'signup-password-hint' : undefined}
            value={password} onChange={event => {PW(event.target.value); setSignupError(null);}}/>
          {registering && <span className={authStyles.help} id="signup-password-hint">Use at least 8 characters.</span>}
        </div>
        {registering && <label>Confirm password
          <input id="auth-confirm-password" name="confirmPassword" type={passwordVisible ? 'text' : 'password'} autoComplete="new-password" required
            aria-invalid={signupError === 'confirmPassword'} aria-describedby={signupError === 'confirmPassword' ? 'signup-confirm-error' : undefined}
            value={passwordConfirmation} onChange={event => {setPasswordConfirmation(event.target.value); setSignupError(null);}}/>
          {signupError === 'confirmPassword' && <span className={authStyles.error} id="signup-confirm-error" role="alert">Passwords don’t match.</span>}
        </label>}
      </>}
      {signingIn && <button className={authStyles.textButton} type="button" disabled={busy} onClick={() => changeMode('reset')}>Forgot password?</button>}
      {(resetting || registering) && emailRateLimited && <p className={authStyles.error} role="alert">Too many email requests. Please wait before trying again.</p>}
      <button className={`btn gold ${authStyles.submit}`} disabled={busy || !auth}>{submitLabel}</button>
      {resetting && <button className={authStyles.textButton} type="button" disabled={busy} onClick={() => changeMode('login')}>Back to sign in</button>}
    </form>

    {auth && googleSignInEnabled && (signingIn || registering) && <>
      <div className={authStyles.divider}>or</div>
      <button className={authStyles.google} type="button" disabled={busy} onClick={startGoogleSignIn}>
        <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.2 3.6l6.85-6.85C35.9 2.38 30.45 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.76 7.16l7.73 6C44.42 38 46.98 31.86 46.98 24.55Z"/>
          <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.75 24c0-1.59.28-3.14.78-4.59l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.82l-7.73-6c-2.15 1.45-4.92 2.32-8.18 2.32-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/>
        </svg>
        Continue with Google
      </button>
    </>}
    {registering && <p className={authStyles.privacy}>Read our <a href="/privacy">Privacy policy</a>.</p>}
    {!authConfigured && <p className={authStyles.help} role="status">Account sign-in is currently unavailable.</p>}
  </section>;
}
const sections=['Overview','Inventory','Categories','Packages','Trekking Packages','Orders','Customers','Messages','Guides','Subscribers','Settings','Users'];const map:Record<string,string>={Inventory:'catalog',Categories:'categories',Packages:'packages',Orders:'orders',Customers:'profiles',Messages:'messages',Guides:'guides',Subscribers:'subscribers',Users:'roles'};
const templates:Record<string,any>={Inventory:{name:'',category:'Tents',description:'',price:0,stock:0,images:[],specs:'',active:true,featured:false,sale_price:null},Categories:{name:''},Packages:{name:'',description:'',price:0,items:[],image:'',active:true,featured:false},Guides:{title:'',category:'',content:'',image:'',active:true},Users:{user_id:'',role:'Staff'}};
async function refresh(){AD(await api('admin'));D(await api('public'))}
function saveAdminEdit() {
  void run(async () => {
    const values = {...edit};
    if (section === 'Packages') {
      const items = parsePackageItems(values.items);
      if (!items) throw Error('Enter a valid package items list.');
      const price = Number(values.price);
      if (!String(values.price ?? '').trim() || !Number.isFinite(price) || price < 0) {
        throw Error('Enter a package rental price of Rs. 0 or more.');
      }
      values.items = items;
      values.price = price;
    }
    if (typeof values.images === 'string') values.images = JSON.parse(values.images);
    await api('manage', {table: map[section], id: values.id, data: values});
    E(null);
    await refresh();
    N('Saved');
  });
}
function adminUI(){if(!user)return login();if(!admin)return <p>Admin access requires an assigned Owner or Staff role.</p>;const rows=admin[map[section]]||[];return <div className="admin"><aside className="side"><div className="brand"><img src={s.logo} alt=""/>Admin</div>{sections.filter(x=>admin.role==='Owner'||!['Users','Settings'].includes(x)).map(x=><button key={x} style={{fontWeight:section===x?800:400}} onClick={()=>{SEC(x);E(null);Q('')}}>{x}</button>)}</aside><main className="stack min-w-0"><h2>{section}</h2>{section==='Trekking Packages'?<TrekAdmin api={api}/>:section==='Overview'?<><div className="gridcards">{[['Today’s orders',admin.orders.filter((o:any)=>o.created_at.slice(0,10)===today()).length],['Pending',admin.orders.filter((o:any)=>o.status==='Pending').length],['Monthly returned order value',money(admin.orders.filter((o:any)=>o.status==='Returned'&&o.created_at.slice(0,7)===today().slice(0,7)).reduce((n:number,o:any)=>n+Number(o.total),0))],['Low stock',admin.catalog.filter((i:any)=>i.stock<3).length]].map(([k,v])=><div className="paper" key={k}><p>{k}</p><h2>{v}</h2></div>)}</div><div className="paper stack"><h3>Orders by status</h3>{['Pending','Confirmed','Picked up','Returned','Cancelled'].map(st=><div key={st}>{st}: {admin.orders.filter((o:any)=>o.status===st).length}<div className="bar" style={{width:100*admin.orders.filter((o:any)=>o.status===st).length/Math.max(1,admin.orders.length)+'%'}}/></div>)}</div></>:section==='Settings'?<form className="paper fields" onSubmit={e=>{e.preventDefault();run(async()=>{const clean={...(edit || admin.settings)};if(typeof clean.gallery_images==='string')clean.gallery_images=JSON.parse(clean.gallery_images||'[]');if(typeof clean.hidden_reviews==='string')clean.hidden_reviews=JSON.parse(clean.hidden_reviews);await api('settings',clean);await refresh();E(null);N('Settings saved')})}}>{Object.entries(edit||admin.settings).filter(([k])=>k!=='gallery_images').map(([k,v])=><Field key={k} name={k} value={Array.isArray(v)?JSON.stringify(v):v} type={typeof v==='boolean'?'checkbox':typeof v==='number'?'number':'text'} onChange={x=>E({...edit||admin.settings,[k]:x})}/>)}<label>Upload logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>run(async()=>{const f=new FormData();f.append('file',e.target.files![0]);E({...edit||admin.settings,logo:(await api('upload',f)).url})})}/></label><div className="gallery-admin-panel">
  <h3>Adventure gallery photos</h3>
  <p className="muted">Upload your adventure photos (JPEG, PNG or WebP, up to 5 MB each). They appear on the homepage after Save settings.</p>
  <label>
    Add gallery photos
    <input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={busy}
      onChange={e => {
        const files = Array.from(e.target.files || []);
        e.currentTarget.value = '';
        if (!files.length) return;
        run(async () => {
          const urls: string[] = [];
          for (const file of files) {
            if (file.size > 5_000_000) throw new Error(`${file.name} is over 5 MB`);
            const form = new FormData();
            form.append('file', file);
            urls.push((await api('upload', form)).url);
          }
          E((current: any) => {
            const base = current || admin.settings;
            const existing = Array.isArray(base.gallery_images) ? base.gallery_images : [];
            return { ...base, gallery_images: [...existing, ...urls] };
          });
          N(`${urls.length} photo(s) uploaded. Click Save settings to publish.`);
        });
      }} />
  </label>
  <div className="gallery-admin-thumbs">
    {(Array.isArray((edit || admin.settings).gallery_images) ? (edit || admin.settings).gallery_images : []).map((url: string, i: number) => (
      <div className="gallery-admin-thumb" key={`${url}-${i}`}>
        <img src={url} alt={`Adventure photo ${i + 1}`} loading="lazy" />
        <button type="button" disabled={busy} onClick={() => E((current: any) => {
          const base = current || admin.settings;
          return { ...base, gallery_images: (Array.isArray(base.gallery_images) ? base.gallery_images : []).filter((_: string, j: number) => j !== i) };
        })}>Remove</button>
      </div>
    ))}
  </div>
  <p className="muted">Removing a photo here only removes it from the gallery list when you save; it does not delete the stored file.</p>
</div><button className="btn" disabled={busy}>Save settings</button></form>:<><div className="row"><input className="max-w-xs" placeholder="Search records" value={query} onChange={e=>Q(e.target.value)}/>{templates[section]&&<button className="btn" onClick={()=>E({...templates[section]})}>Add new</button>}{section==='Subscribers'&&<button className="btn" onClick={()=>{const csv=['name,contact,created_at',...rows.map((r:any)=>[r.name,r.contact,r.created_at].map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(','))].join('\n');const u=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=u;a.download='subscribers.csv';a.click();URL.revokeObjectURL(u)}}>Export CSV</button>}</div>{edit&&<form className="paper fields" onSubmit={event=>{event.preventDefault();saveAdminEdit()}}>{Object.keys(templates[section]||{}).filter(key=>section!=='Packages'||key!=='price').map(k=><Field key={k} name={k} value={Array.isArray(edit[k])?JSON.stringify(edit[k]):edit[k]} type={typeof edit[k]==='boolean'?'checkbox':typeof edit[k]==='number'?'number':['description','content','specs','items','images'].includes(k)?'textarea':'text'} onChange={v=>E({...edit,[k]:v})}/>)}{section==='Inventory' && Array.isArray(edit.images) && edit.images.length>1 &&
  <div className="cover-picker">
    <p>Use a clean, square product photo first and a photo of the gear in use second. The second photo appears on hover.</p>
    <div className="gallery-options">
      {edit.images.map((src:string,i:number)=>{
        function position(at:number) {
          const photos = [...edit.images];
          photos.splice(i,1);
          photos.splice(at,0,src);
          E({...edit,images:photos});
        }
        return <div key={i}>
          <GearImage src={src} alt={'Photo '+(i+1)} sizes="128px"/>
          <button type="button" aria-pressed={i===0} disabled={i===0} onClick={()=>position(0)}>{i===0?'✓ Cover':'Set cover'}</button>
          {i>0 && <button type="button" aria-pressed={i===1} disabled={i===1} onClick={()=>position(1)}>{i===1?'✓ Hover':'Set hover'}</button>}
        </div>;
      })}
    </div>
  </div>}
{['Inventory','Packages','Guides'].includes(section)&&<label>Upload images<input type="file" multiple={section==='Inventory'} accept="image/jpeg,image/png,image/webp" onChange={e=>run(async()=>{const urls=[];for(const file of Array.from(e.target.files||[])){const f=new FormData();f.append('file',file);urls.push((await api('upload',f)).url)}E({...edit,...(section==='Inventory'?{images:[...(Array.isArray(edit.images)?edit.images:JSON.parse(edit.images||'[]')),...urls]}:{image:urls[0]})})})}/></label>}
{section === 'Packages' && <PackagePricingFields
  items={edit.items}
  catalog={admin.catalog}
  price={edit.price}
  onItemsChange={items => E((current: any) => ({...current, items}))}
  onPriceChange={price => E((current: any) => ({...current, price}))}
/>}
<button
  className="btn"
  type={section === 'Packages' ? 'submit' : 'button'}
  onClick={section === 'Packages' ? undefined : saveAdminEdit}
  disabled={busy}
>Save changes</button>
<button type="button" onClick={()=>E(null)}>Cancel</button></form>}<div className="scroll paper"><table><thead><tr><th>Record</th><th>Details</th><th>Actions</th></tr></thead><tbody>{rows.filter((r:any)=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase())).map((r:any)=><tr key={r.id||r.user_id}><td>{r.name||r.title||r.user_id}</td><td>{section==='Orders'?<div className="stack"><strong>CL-{r.number} · {money(r.total)}</strong><p>{r.pickup} → {r.return_date}</p><p>{r.phone}</p>{(r.nic || r.email) && <details><summary>Customer identification and email</summary>{r.nic && <p>NIC: {r.nic}</p>}{r.email && <p>Email: {r.email}</p>}</details>}<p>{r.delivery?'Delivery: '+r.address:'Pickup at Camping Lodge'}</p>{r.notes&&<p>Customer notes: {r.notes}</p>}{r.status==='Pending'&&r.hold_until&&<p>Stock hold until {new Date(r.hold_until).toLocaleString('en-LK',{timeZone:'Asia/Colombo'})} (Sri Lanka)</p>}{r.lines.map((l:any,i:number)=><p key={i}>{l.name} × {l.quantity}</p>)}<select aria-label="Order status" value={r.status} onChange={e=>run(async()=>{await api('manage',{table:'orders',id:r.id,data:{status:e.target.value}});await refresh()})}>{['Pending','Confirmed','Picked up','Returned','Cancelled'].map(st=><option key={st}>{st}</option>)}</select></div>:section==='Messages'?<div>{r.subject}<p>{r.message}</p><p>{r.email} · {r.read?'Read':'Unread'}</p></div>:section==='Inventory'?`${money(r.price)} · ${r.stock} in stock`:section==='Subscribers'?r.contact:section==='Customers'?<>{r.phone}<p>{admin.orders.filter((o:any)=>o.user_id===r.id).length} orders</p></>:r.role||r.category||r.description||''}</td><td><div className="row">{templates[section]&&<><button onClick={()=>E({...r})}>Edit</button><button onClick={()=>{if(confirm('Delete this record?'))run(async()=>{await api('manage',{table:map[section],id:r.id||r.user_id,remove:true});await refresh()})}}>Delete</button></>}{section==='Orders'&&<><a href={'https://wa.me/'+r.phone.replace(/\D/g,'').replace(/^0/,'94')}>WhatsApp</a><button onClick={()=>{DT(r);setTimeout(()=>window.print(),300)}}>Print receipt</button></>}{section==='Messages'&&<><a href={'mailto:'+r.email}>Reply</a><button onClick={()=>run(async()=>{await api('manage',{table:'messages',id:r.id,data:{...r,read:!r.read}});await refresh()})}>Toggle read</button></>}</div></td></tr>)}</tbody></table>{!rows.length&&<p>No records yet.</p>}</div></>}</main></div>}
return <>
<dialog ref={rentalDateDialog} className="paper rental-date-dialog" aria-labelledby="rental-date-dialog-title">
  <form className="fields" onSubmit={event => {
    event.preventDefault();
    confirmRentalDates();
  }}>
    <h2 id="rental-date-dialog-title">Choose valid rental dates</h2>
    {dates()}
    <div className="row rental-date-dialog-actions">
      <button type="button" className="btn outline" onClick={() => rentalDateDialog.current?.close()}>Close</button>
      <button type="submit" className="btn gold" disabled={!validDates}>Use these dates</button>
    </div>
  </form>
</dialog>
<div className="storefront-header">
<header className="nav camping-nav">
  <a className="brand" href="/">
    <BrandLogo src={s.logo} alt="Camping Lodge logo" />
    {s.name}
  </a>
  <nav id="camping-mobile-navigation" className={'camping-nav-links'+(mobileMenuOpen?' is-open':'')} aria-label="Main navigation">
    {[
      ['', 'Home'],
      ['rent', 'Rent Items'],
      ['packages', 'Packages'],
      ...(s.buy_live ? [['buy', 'Buy']] : []),
      ...(s.guide ? [['guide', 'Treks']] : []),
      ['contact', 'Contact']
    ].map(([p,n]) => (
      <a
        key={p}
        href={'/'+p}
        aria-current={page===p?'page':undefined}
        onClick={()=>setMobileMenuOpen(false)}
      >{n}</a>
    ))}
  </nav>
  <div className="row camping-nav-actions">
    <a className="cart-link" href="/cart" aria-label="Shopping cart">
      <CartIcon size={22} />
      <span className="cart-count" key={unitCount}>{unitCount}</span>
    </a>
      <a href="/account" className="btn nav-login" aria-label={user && accountName ? `My account, ${accountName}` : accountLabel}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="7.5" r="4"/>
          <path d="M4 21v-1a8 6 0 0 1 16 0v1"/>
        </svg>
        <span dir="auto">{accountLabel}</span>
      </a>
    <button
      type="button"
      className="camping-menu-toggle"
      aria-label={mobileMenuOpen?'Close navigation menu':'Open navigation menu'}
      aria-controls="camping-mobile-navigation"
      aria-expanded={mobileMenuOpen}
      onClick={()=>setMobileMenuOpen(open=>!open)}
    >
      <span className="camping-menu-lines" aria-hidden="true"><span/><span/><span/></span>
    </button>
  </div>
</header>
{showCartBar && unitCount > 0 && <aside className="cart-dock"><a href="/cart" key={unitCount}><CartIcon size={21}/><span aria-live="polite">{unitCount} {unitCount === 1 ? "item" : "items"} · {validDates && cart.every(line => get(line)) ? money(total) : "Review cart"}</span><strong>View cart →</strong></a></aside>}
</div>
{authError&&<div className="notice" role="alert">{authError} <a href="/account">Go to account</a> <button onClick={()=>setAuthError('')} aria-label="Dismiss sign-in error">×</button></div>}{notice&&<div className="notice" role="status">{notice} <button onClick={()=>N('')} aria-label="Dismiss">×</button></div>}{data.unavailable&&<div className="notice"><p role="status">The rental catalogue is temporarily unavailable.</p><button type="button" onClick={()=>retryCatalogue(attempt=>attempt+1)}>Retry catalogue</button></div>}{stockError&&<div className="notice"><p role="status">{stockError}</p><button type="button" onClick={()=>{setStockError('');reloadStock(attempt=>attempt+1)}}>Retry availability</button></div>}{data.demo&&<div className="text-center text-sm p-2 bg-cream">Demo catalogue · connect Supabase to accept real orders.</div>}
{page===''?<><section className="hero" ><AdventureVisual/><div className="wrap stack hero-copy"><p className="eyebrow">Kandy · Sri Lanka · Gear rental</p><h1>Beyond<br/>the <em>ordinary.</em></h1><p className="max-w-md">Rent tents and camping equipment in Kandy, Sri Lanka. Choose gear for your own trip or explore our ready-made packages.</p><div className="row">{link('/rent','Browse rental gear','btn gold')}{link('/packages','View packages','btn outline')}</div></div></section><div className="wrap"><HowItWorks cartIcon={<CartIcon size={24}/>}/><section ref={featuredSection} className="section stack"><div className="row space"><h2>Featured rental gear</h2>{link('/rent','Explore all','btn outline')}</div>{cards(data.catalog.filter((p:any)=>p.featured))}</section><section className="section stack"><h2>Explore categories</h2><div className="gridcards category-mobile-grid">
  {Array.from(categories, ([key, name]) => <a className="paper" href={'/rent?category='+encodeURIComponent(key)} key={key}><GearIcon category={name} className="category-icon"/><h3>{name}</h3></a>)}</div></section><section className="section stack"><h2>Ready-made adventures</h2>{cards(data.packages.filter((p:any)=>p.featured),'package')}</section><section className="section stack"><h2>Why Camping Lodge?</h2><div className="gridcards">{['Quality gear','Affordable daily rentals','Based in Kandy','Easy WhatsApp booking'].map(x=><div className="paper" key={x}>✓ {x}</div>)}</div></section><GoogleReviews mapUrl={s.map_url || s.map} /><section className="section stack">
  <div className="row space">
    <div>
      <p className="eyebrow">OUR FIELD JOURNAL</p>
      <h2>Adventure gallery</h2>
    </div>
  </div>
  <AdventureGallery images={Array.isArray(s.gallery_images) ? s.gallery_images : []} />
</section>{contactInfo()}</div></>:<div className={product || page==='rent' ? 'wrap shop-page' : 'wrap stack'}>{product ? productPage() : page==='rent' ? cataloguePage() :page==='packages'?<><h1>Camping gear rental packages in Kandy</h1><p>Compare the gear included in each package and its daily rate in LKR. Choose your pickup and return dates to check availability.</p>{dates()}{cards(data.packages,'package',true)}</>:cartPage?checkout():page==='buy'?<div className="paper stack"><p className="eyebrow">The next adventure</p><h1>{s.buy_live?'Shop gear':'Coming soon'}</h1><p>{s.buy_live?'Contact us to purchase listed gear.':'Own your adventure. Camping equipment sales are on the way.'}</p>{s.launch_date&&<p>Planned launch: {s.launch_date}</p>}{s.buy_live?data.catalog.filter((p:any)=>p.sale_price!=null).map((p:any)=><div className="row" key={p.id}>{p.name} · {money(p.sale_price)} {link(wa('I would like to buy '+p.name),'Enquire')}</div>):<form className="fields max-w-lg" onSubmit={e=>{e.preventDefault();run(async()=>{await api('subscribe',details);N('You are on the notification list.')})}}>{formField('name','Name')}{formField('contact','Phone or email')}<button className="btn" disabled={busy}>Notify me</button></form>}</div>:
page === 'guide' ? (
  <>
    {children}
    {path === 'guide' && data.guides.length > 0 && <details className="paper">
      <summary className="cursor-pointer">Camping tips and guides</summary>

    <div className="gridcards guide-grid">
      {data.guides.map((g: any, i: number) => {
        const guide = getCampingGuide(g.title, g.content);
        return (
          <article
            key={g.id || i}
            className="paper stack guide-card"
          >
            <div className="guide-card-media">
              <Photo
                src={g.image}
                name={g.title}
                category={g.category}
              />
            </div>

            <span className="badge">
              {g.category}
            </span>

            <h2 className="guide-card-title">
              {g.title}
            </h2>

            <details className="guide-card-details">
              <summary>Read guide</summary>

              {guide ? (
                <div className="guide-article">
                  {guide.sections.map(([heading, body]) => <section key={heading}>
                    <h3>{heading}</h3>
                    <p>{body}</p>
                  </section>)}
                  <ul className="guide-source-links">
                    {guide.sources.map(([label, url]) => <li key={url}><a href={url}>{label}</a></li>)}
                  </ul>
                </div>
              ) : <p className="whitespace-pre-wrap">{g.content}</p>}
            </details>
          </article>
        );
      })}
    </div>
  </details>}
  </>
)
:['about','privacy','refund'].includes(page)?<InfoPages page={page} s={s}/>:page==='contact'?<div className="contact-page stack"><header className="contact-hero"><p className="eyebrow">KANDY · SRI LANKA / CONTACT</p><h1>Contact <em>us.</em></h1><p>Every adventure begins with a conversation. Ask about gear, availability or your next trip.</p><div className="row contact-tags"><span>✦ Rental enquiries</span><span>✦ Gear advice</span><span>✦ Pickup & delivery</span></div></header><div className="contact-layout"><form className="paper fields contact-form" onSubmit={e=>{e.preventDefault();run(async()=>{const x=await api('contact',details);N(x.emailed?'Message saved and emailed.':'Message saved. Email notification is unavailable.')})}}><p className="eyebrow">GET IN TOUCH</p><h2>Send us a <em>message.</em></h2>{formField('name','Name')}{formField('phone','Phone','tel',false)}{formField('email','Email','email')}{formField('subject','Subject')}{formField('message','Message','textarea')}<div className="hiddenfield" aria-hidden="true"><input tabIndex={-1} value={details.website} onChange={e=>set('website',e.target.value)} autoComplete="off"/></div><button className="btn gold" disabled={busy}>Send message</button>{link(wa(`${details.subject}\n${details.name}\n${details.phone}\n${details.message}`),'Send via WhatsApp','btn outline')}</form><aside className="stack"><a className="paper contact-whatsapp" href={wa('Hello Camping Lodge! I have a rental question.')}><span>WHATSAPP / DIRECT</span><h3>Let's plan your adventure ↗</h3><p>Ask about rental availability and packages.</p></a><div className="paper stack contact-card"><p className="eyebrow">BUSINESS CONTACT</p><h3>{s.name}</h3><ContactDetails s={s} wa={wa}/></div><div className="paper stack"><p className="eyebrow">FOLLOW THE JOURNEY</p><SocialBadges s={s}/></div><ContactLocationMap embed={s.map_embed}/></aside></div><VisitSection s={s} wa={wa}/></div>:page==='reviews'?<><GoogleReviews mapUrl={s.map_url || s.map} pageHeading />{s.place_id && link('https://search.google.com/local/writereview?placeid='+encodeURIComponent(s.place_id),'Write a Google review')}</>:page==='admin'?adminUI():page==='account'||page==='login'?(!user||mode==='update'?login():<><div className="row space"><h2>My account</h2><button className="btn outline" onClick={()=>run(async()=>{await auth?.auth.signOut();location.href='/'})}>Sign out</button></div>{account?.role&&link('/admin','Admin dashboard')}<form className="paper fields" onSubmit={e=>{e.preventDefault();run(async()=>{await api('profile',details);
  A((prev:any) => ({...prev, profile: {...prev?.profile, id:user.id, name:details.name}}));
  N('Profile saved')})}}>{formField('name','Name')}{formField('phone','Phone','tel')}{formField('address','Saved address','textarea',false)}<button className="btn">Save profile</button></form><h3>Order history</h3>{account?.orders?.map((o:any)=><div className="paper row space" key={o.id}><span>CL-{o.number} · {o.status} · {money(o.total)}</span><button className="btn" onClick={()=>{try{const lines=reorderLines(o.lines,data.packages);localStorage.setItem('cl-cart',JSON.stringify(lines));location.href='/cart'}catch(e){N(e instanceof Error?e.message:'Could not rebuild your cart.')}}}>Reorder</button></div>)}<h3>Favorites</h3>{cards(data.catalog.filter((p:any)=>account?.favorites?.some((f:any)=>f.item_id===p.id)))}</>):null}</div>}
<PremiumFooter s={s} wa={wa}/>
<FloatingChat href={wa('Hello Camping Lodge!')}/>

{detail && (
  <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onClick={() => DT(null)}>
    <article className="paper stack max-w-lg w-full max-h-[90vh] overflow-auto" onClick={event => event.stopPropagation()}>
      <button type="button" onClick={() => DT(null)}>Close ×</button>
      <h2>Rental receipt CL-{detail.number}</h2>
      <p>{detail.name} · {detail.phone}</p>
      <p>{detail.pickup} - {detail.return_date}</p>
      {detail.lines.map((line: any, index: number) => <p key={index}>{line.name} × {line.quantity}</p>)}
      <h3>{money(detail.total)} · {detail.status}</h3>
    </article>
  </div>
)}
</>}
