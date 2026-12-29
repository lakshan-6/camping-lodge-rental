import { preference, privateLocation } from './consent';
// Each tool runs only when its ID is set at build time.
// Google Analytics 4: NEXT_PUBLIC_GA_MEASUREMENT_ID. Microsoft Clarity: NEXT_PUBLIC_CLARITY_PROJECT_ID.
const configuredGa = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
export const gaId = configuredGa && /^G-[A-Z0-9]{4,20}$/i.test(configuredGa) ? configuredGa : undefined;
const configuredClarity = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim();
export const clarityId = configuredClarity && /^[a-z0-9]{6,20}$/i.test(configuredClarity) ? configuredClarity : undefined;

// Clarity is never loaded where customer details or sign-in tokens are on screen.
export const clarityExcludedPath = (path: string) => /^\/(admin|account|login|cart|checkout)(\/|$)/i.test(path);

type Gtag = (command: 'event', name: string, params?: Record<string, unknown>) => void;
type Clarity = (command: 'event' | 'stop', name?: string) => void;

// The browser keeps a Supabase session under this key while someone is signed in.
export const isSessionKey = (key: string | null) => !!key && /^sb-.+-auth-token$/.test(key);

// Ends Clarity's recording on this page; it does not start again until the next page load.
export function stopClarity() {
  if (clarityId && typeof window !== 'undefined') (window as Window & { clarity?: Clarity }).clarity?.('stop');
}

// Never put customer details (name, phone, NIC or passport number, messages) in event parameters.
export function track(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined' || preference() !== 'allow' || privateLocation(new URL(window.location.href))) return;
  const tools = window as Window & { gtag?: Gtag; clarity?: Clarity };
  if (gaId) {
    if (tools.gtag) tools.gtag('event', name, params);
    else {
      // Keep early interactions in the same queue that the GA bootstrap uses.
      const queue = ((window as Window & {dataLayer?: unknown[]}).dataLayer ??= []);
      const enqueue: Gtag = function () { queue.push(arguments); };
      enqueue('event', name, {...params, send_to: gaId});
    }
  }
  // Clarity events carry only the name; they let recordings be filtered by what the visitor did.
  if (clarityId) tools.clarity?.('event', name);
}

type RentalItem = {id:string; name:string; price?:number|string; category?:string};

export function rentalItem(product: RentalItem, kind:string, quantity:number, days:number) {
  return {
    item_id: product.id, item_name: product.name, quantity,
    price: Number(product.price || 0) * days,
    item_category: kind === 'package' ? 'Camping package' : product.category?.trim() || 'Gear',
  };
}

export function trackAddition(product: RentalItem, kind:string, quantity:number, days:number) {
  if (quantity <= 0) return;
  const item = rentalItem(product, kind, quantity, days);
  track('add_to_cart', {currency:'LKR', value:item.price * quantity, rental_days:days, items:[item]});
}

export function trackWhatsApp(source: 'checkout' | 'trek' | 'rental' | 'contact' | 'general') {
  track('whatsapp_click', {link_location: window.location.pathname, enquiry_source: source});
}
