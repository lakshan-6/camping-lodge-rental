// Each tool runs only when its ID is set at build time.
// Google Analytics 4: NEXT_PUBLIC_GA_MEASUREMENT_ID. Microsoft Clarity: NEXT_PUBLIC_CLARITY_PROJECT_ID.
const configuredGa = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
export const gaId = configuredGa && /^G-[A-Z0-9]{4,20}$/i.test(configuredGa) ? configuredGa : undefined;
const configuredClarity = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim();
export const clarityId = configuredClarity && /^[a-z0-9]{6,20}$/i.test(configuredClarity) ? configuredClarity : undefined;

// Clarity is never loaded where customer details or sign-in tokens are on screen.
export const clarityExcludedPath = (path: string) => /^\/(admin|account|login)(\/|$)/.test(path);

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
  if (typeof window === 'undefined') return;
  const tools = window as Window & { gtag?: Gtag; clarity?: Clarity };
  if (gaId) tools.gtag?.('event', name, params);
  // Clarity events carry only the name; they let recordings be filtered by what the visitor did.
  if (clarityId) tools.clarity?.('event', name);
}
