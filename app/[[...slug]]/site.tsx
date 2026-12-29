'use client';
import {
  BrandLogo,
  SocialBadges,
  ContactDetails,
  VisitSection,
  ContactLocationMap,
  PremiumFooter,
} from '../../components/BrandSections';

import { HowItWorks } from '../../components/HowItWorks';

import { memo, useCallback, useMemo, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import defaults from '../../lib/defaults.json';
import { reorderLines } from '../../lib/rental-stock';
const GuideCards = dynamic(() => import('../../components/GuideCards'));
import { GearImage } from '../../components/GearImage';
const AdventureGallery = memo(dynamic(() =>
  import('../../components/AdventureGallery').then((module) => module.AdventureGallery),
));
const GoogleReviews = dynamic(() => import('../../components/GoogleReviews'));
const AdminPanel = dynamic(() => import('../../components/AdminPanel'));
import { AdventureVisual, GearIcon } from '../../components/AdventureVisual';
const RentalCheckout = dynamic(() =>
  import('../../components/RentalCheckout').then((mod) => mod.RentalCheckout),
);
import { ProductGallery, GearSkeleton, GearCover } from '../../components/RentalDisplay';
import { PackageSlider } from '../../components/PackageSlider';
import { rentalPath } from '../../lib/rental-url';
import authStyles from './auth-panel.module.css';
import { normalizeContactPhone } from '../../lib/contact-phone';
import { rentalItem, trackAddition } from '../../lib/analytics';
import {
  categoryHeading,
  categoryIntro,
  categoryKey,
  categorySlug,
  categoryTitle,
  isCategoryPath,
} from '../../lib/gear-categories';
import { publicPages } from '../../lib/seo';
const authUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const authConfigured =
  authUrl &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(authUrl) &&
  authKey &&
  !authKey.startsWith('YOUR_');

import { FloatingChat } from '../../components/FloatingChat';
import { CartQuantityInput, CartIcon } from '../../components/CartControls';
import { Field } from '../../components/Field';
import { type PackageLine } from '../../lib/package-items';
import { money } from '../../lib/money';
import {
  DAY_MS,
  today,
  nextDate,
  isCalendarDate,
  validRentalDates,
  restoreRentalDateSelection,
  type RentalDates,
  type RentalDateSelection,
} from '../../lib/rental-dates';
const Photo = memo(function Photo({
  src,
  name,
  category,
  grid,
  priority,
  packageCard,
}: {
  src?: string;
  name: string;
  category?: string;
  grid?: boolean;
  priority?: boolean;
  packageCard?: boolean;
}) {
  if (!src)
    return (
      <div className="placeholder" role="img" aria-label={name}>
        <GearIcon category={category} />
        <span className="placeholder-label">{category || 'Outdoor gear'} / image pending</span>
      </div>
    );
  // Mobile package cards span the row. Rental items share it in two columns.
  const sizes = !grid
    ? '(max-width: 640px) 85vw, (max-width: 1100px) 48vw, 420px'
    : packageCard
      ? '(max-width: 700px) calc(100vw - 60px), (max-width: 1100px) 45vw, 360px'
      : '(max-width: 700px) calc(50vw - 43px), (max-width: 1100px) 32vw, 256px';
  return (
    <GearImage
      className="photo"
      src={src}
      alt={name}
      sizes={sizes}
      listing={grid}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
    />
  );
});
type CardProduct = {
  id: string;
  name: string;
  price: number;
  category?: string;
  image?: string;
  images?: string[];
};

// A cart update changes only the matching card's quantity. Keep callback identities
// stable and let React compare all props so dates and signed-in state stay current.
const RentalCard = memo(function RentalCard({
  p,
  kind,
  gridMode,
  priority,
  categoryLabel,
  signedIn,
  isFavorite,
  toggleFavorite,
  packageContents,
  cartQuantityControl,
  quantity,
}: {
  p: CardProduct;
  kind: string;
  gridMode: boolean;
  priority: boolean;
  categoryLabel: string;
  signedIn: boolean;
  isFavorite: boolean;
  quantity: number;
  toggleFavorite: (id: string, remove: boolean) => void;
  packageContents: (p: CardProduct, preview: boolean) => React.ReactNode;
  cartQuantityControl: (p: CardProduct, kind: string, quantity: number) => React.ReactNode;
}) {
  const CardHeading = gridMode ? 'h2' : 'h3';
  const href = rentalPath(p, kind === 'package' ? 'packages' : 'rent');
  return (
    <article
      className={`paper stack gear-card ${
        kind === 'package' ? 'gear-card--package' : 'gear-card--item'
      }`}
    >
      <div className="gear-card-media">
        <GearCover images={p.images || []} name={p.name}>
          <a className="gear-photo-link" href={href} aria-label={'View ' + p.name} />
          <Photo
            src={p.images?.[0] || p.image}
            grid={gridMode}
            packageCard={kind === 'package'}
            priority={priority}
            name={p.name}
            category={p.category}
          />
        </GearCover>
        {kind === 'item' && signedIn && (
          <button
            type="button"
            className="gear-favorite"
            aria-label="Favorite"
            aria-pressed={isFavorite}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            onClick={() => toggleFavorite(p.id, isFavorite)}
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill={isFavorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 20.5 4.6 13.1a4.7 4.7 0 0 1 6.6-6.7l.8.8.8-.8a4.7 4.7 0 0 1 6.6 6.7Z" />
            </svg>
          </button>
        )}
      </div>

      <div className="row space gear-card-meta">
        <span className="badge">{categoryLabel}</span>
      </div>

      <CardHeading className="gear-card-title">
        <a href={href}>{p.name}</a>
      </CardHeading>

      <div className="price">
        {money(p.price)}
        <small className="muted"> / day</small>
      </div>

      {kind === 'package' && packageContents(p, true)}

      <div className="row gear-card-actions">
        <a className="btn outline gear-details-button" href={href} aria-label={'Details for ' + p.name}>
          Details
        </a>
        {cartQuantityControl(p, kind, quantity)}
      </div>
    </article>
  );
});

export default function Site({
  path,
  children,
  product,
  initialSettings,
  initialGuides,
  initialCategories,
  initialCatalog = [],
  initialPackages = [],
  initialCategory = '',
}: {
  path: string;
  children?: React.ReactNode;
  product?: any;
  initialSettings?: any;
  initialGuides?: { title: string; content: string }[];
  initialCategories?: { name: string }[];
  initialCatalog?: any[];
  initialPackages?: any[];
  initialCategory?: string;
}) {
  const page = path.split('/')[0];
  const [data, D] = useState<any>({
    settings: initialSettings ?? defaults,
    catalog: initialCatalog,
    packages: initialPackages,
    categories: initialCategories ?? [],
    guides: initialGuides ?? [],
    demo: false,
    loading: !initialCategories,
  });
  const [token, T] = useState('');
  const [user, U] = useState<any>(null);
  const [account, A] = useState<any>(null);
  const [admin, AD] = useState<any>(null);
  const [cart, C] = useState<any[]>([]);
  // Keep the first render identical to the server. Only checkout needs to
  // wait for an empty cart. Public listings can keep their initial state.
  const [cartRestored, setCartRestored] = useState(false);
  const initialCart = useRef(cart);
  const [notice, N] = useState('');
  const [query, Q] = useState('');
  const [cat, K] = useState(initialCategory);
  const [sort, S] = useState('newest');
  const [details, F] = useState<any>({
    name: '',
    phone: '',
    nic: '',
    address: '',
    notes: '',
    delivery: false,
    website: '',
    email: '',
    subject: '',
    message: '',
    contact: '',
  });
  const [mode, M] = useState('login');
  const [password, PW] = useState('');
  const [busy, B] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [auth, setAuth] = useState<import('@supabase/supabase-js').SupabaseClient | null>(null);
  const [googleSignInEnabled, setGoogleSignInEnabled] = useState(false);
  useEffect(() => {
    if (!authUrl || !authKey || !authConfigured || !['account', 'login', 'admin'].includes(page)) return;
    // Match the available sign-in methods to this project's public Auth settings.
    const controller = new AbortController();
    fetch(authUrl + '/auth/v1/settings', {
      headers: { apikey: authKey },
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((settings) => {
        if (!controller.signal.aborted) setGoogleSignInEnabled(settings?.external?.google === true);
      })
      .catch(() => {
        /* Keep email sign-in available if provider discovery fails. */
      });
    return () => controller.abort();
  }, [page]);
  const [filtersOpen, showFilters] = useState(false);
  const [requestedUnits, setRequestedUnits] = useState(1);
  const [currentDay, setCurrentDay] = useState(today);
  const [rentalDateSelection, setRentalDateSelection] = useState(() =>
    restoreRentalDateSelection(null, currentDay),
  );
  const initialDates = useRef(rentalDateSelection);
  const [pickup, ret] = rentalDateSelection.dates;
  const rentalDateDialog = useRef<HTMLDialogElement>(null);
  const s = data.settings;
  const days = Math.max(1, Math.round((Date.parse(ret) - Date.parse(pickup)) / DAY_MS) || 1);
  const set = (k: string, v: any) => F((x: any) => ({ ...x, [k]: v }));
  const api = useCallback(
    async function api(action: string, body?: any, t = token) {
      const res = await fetch('/api/' + action, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          ...(t ? { Authorization: 'Bearer ' + t } : {}),
          ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: body instanceof FormData ? body : JSON.stringify(body) }),
      });
      const j = await res.json();
      if (!res.ok) throw Object.assign(Error(j.error || 'Request failed'), { status: res.status });
      return j;
    },
    [token],
  );
  const run = useCallback(
    async function run(fn: () => Promise<any>) {
      if (busy) return;
      B(true);
      N('');
      try {
        await fn();
      } catch (e: any) {
        N(e.message);
      } finally {
        B(false);
      }
    },
    [busy],
  );
  useEffect(() => {
    const filters = new URLSearchParams(location.search);
    K(filters.get('category') || initialCategory);
    if (page === 'rent') Q(filters.get('q') || '');
    try {
      const lines = JSON.parse(localStorage.getItem('cl-cart') || '[]');
      if (Array.isArray(lines) && lines.length)
        C(
          lines.filter(
            (line) =>
              typeof line?.id === 'string' &&
              ['item', 'package'].includes(line.kind) &&
              Number.isInteger(line.quantity) &&
              line.quantity > 0,
          ),
        );
    } catch {}
    if (page === 'cart' || page === 'checkout') setCartRestored(true);
  }, []);
  const [catalogueAttempt, retryCatalogue] = useState(0);
  useEffect(() => {
    if (!authConfigured || !authUrl || !authKey) return;
    const url = authUrl,
      key = authKey;
    const sessionKey = 'sb-' + new URL(url).hostname.split('.')[0] + '-auth-token';
    let active = true,
      started = false;
    let unsubscribe: (() => void) | undefined;
    async function connect() {
      if (started) return;
      started = true;
      try {
        const { createClient } = await import('@supabase/supabase-js');
        if (!active) return;
        const client = createClient(url, key);
        setAuth(client);
        const {
          data: { subscription },
        } = client.auth.onAuthStateChange((event, session) => {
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
      try {
        if (localStorage.getItem(sessionKey)) void connect();
      } catch {}
    };
    if (
      ['admin', 'account', 'login'].includes(page) ||
      location.hash.includes('access_token=') ||
      new URLSearchParams(location.search).has('code')
    )
      void connect();
    else sync();
    window.addEventListener('storage', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
      unsubscribe?.();
    };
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
    const restored = restoreRentalDateSelection(saved, day, confirmation);
    setRentalDateSelection((previous) =>
      previous.dates[0] === restored.dates[0] &&
      previous.dates[1] === restored.dates[1] &&
      previous.selected[0] === restored.selected[0] &&
      previous.selected[1] === restored.selected[1]
        ? previous
        : restored,
    );

    function refreshDay() {
      const next = today();
      if (next === day) return;
      day = next;
      setCurrentDay(next);
      setRentalDateSelection((selection) =>
        selection.dates[0] < next ? restoreRentalDateSelection(null, next) : selection,
      );
    }

    const timer = window.setInterval(refreshDay, 60_000);
    window.addEventListener('focus', refreshDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshDay);
    };
  }, []);
  useEffect(() => {
    // Complete server-rendered listings need no second catalogue download or redraw.
    const complete =
      initialCategories ||
      initialGuides ||
      page === 'reviews' ||
      (initialSettings && ['contact', 'about', 'faq', 'privacy', 'refund'].includes(page));
    if (complete && catalogueAttempt === 0) return;
    let active = true;
    if (catalogueAttempt > 0) D((previous: any) => ({ ...previous, loading: true, unavailable: false }));
    api('public')
      .then((result) => {
        if (active) D({ ...result, loading: false, unavailable: false });
      })
      .catch(() => {
        if (active) D((previous: any) => ({ ...previous, loading: false, unavailable: true }));
      });
    return () => {
      active = false;
    };
  }, [catalogueAttempt, initialCategories, initialGuides, initialSettings, page]);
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
    setAuthError(
      error === 'access_denied'
        ? 'Sign-in was declined or cancelled. Try again or sign in with email.'
        : 'The sign-in link could not be completed. Try signing in again.',
    );
    for (const key of ['error', 'error_code', 'error_description']) url.searchParams.delete(key);
    if (fragment.has('error')) url.hash = '';
    history.replaceState(history.state, '', url);
  }, []);
  useEffect(() => {
    if (cart !== initialCart.current)
      try {
        localStorage.setItem('cl-cart', JSON.stringify(cart));
      } catch {}
  }, [cart]);
  useEffect(() => {
    if (!token) {
      A(null);
      AD(null);
      return;
    }
    api('account', undefined, token)
      .then((x) => {
        A(x);
        if (x.profile) F((v: any) => ({ ...v, ...x.profile }));
      })
      .catch((e) => N(e.message));
    if (page === 'admin')
      api('admin', undefined, token)
        .then(AD)
        .catch((e) => N(e.message));
  }, [token, page]);
  const { categories, shopCategories } = useMemo(() => {
    const categories = new Map<string, string>();
    for (const { name } of data.categories) categories.set(categoryKey(name), name);
    for (const item of data.catalog) {
      const key = categoryKey(item.category);
      if (key && !categories.has(key)) categories.set(key, item.category.trim());
    }
    // Categories with gear in them have a page (/rent/tents). Listed once each, in the admin's order.
    const stocked = new Set(data.catalog.map((item: any) => categorySlug(item.category)));
    const shopCategories = new Map<string, string>();
    for (const name of categories.values()) {
      const slug = categorySlug(name);
      if (slug && stocked.has(slug) && !shopCategories.has(slug)) shopCategories.set(slug, name);
    }

    return { categories, shopCategories };
  }, [data.categories, data.catalog]);

  const gearById = useMemo(
    () => new Map<string, any>(data.catalog.map((item: { id: string }) => [item.id, item])),
    [data.catalog],
  );
  const bundlesById = useMemo(
    () => new Map<string, any>(data.packages.map((item: { id: string }) => [item.id, item])),
    [data.packages],
  );
  const quantities = useMemo(
    () => new Map(cart.map((line) => [line.kind + ':' + line.id, line.quantity])),
    [cart],
  );
  const favorites = useMemo(
    () => new Set<string>(account?.favorites?.map((f: { item_id: string }) => f.item_id)),
    [account?.favorites],
  );
  const shopCategory = page === 'rent' && !product ? shopCategories.get(categorySlug(cat)) : undefined;
  // Choosing a category filters in place and updates the address, title and history like a page change.
  function chooseCategory(event: React.MouseEvent<HTMLAnchorElement>, slug: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    K(slug);
    const target = slug ? '/rent/' + slug : '/rent';
    if (location.pathname + location.search !== target) history.pushState(null, '', target);
  }
  useEffect(() => {
    if (page !== 'rent' || product) return;
    const sync = () =>
      K(
        isCategoryPath(location.pathname)
          ? location.pathname.split('/')[2]
          : new URLSearchParams(location.search).get('category') || '',
      );
    addEventListener('popstate', sync);
    return () => removeEventListener('popstate', sync);
  }, [page, product]);
  useEffect(() => {
    if (page === 'rent' && !product)
      document.title = `${shopCategory ? categoryTitle(shopCategory) : publicPages.rent[0]} | ${s.name}`;
  }, [page, product, shopCategory, s.name]);
  const cartPage = page === 'cart' || page === 'checkout';
  const get = (c: any) => (c.kind === 'item' ? gearById : bundlesById).get(c.id);
  const total = cart.reduce((n, c) => n + Number(get(c)?.price || 0) * c.quantity * days, 0);
  const dateKey = pickup + '/' + ret;
  const validDates = validRentalDates(pickup, ret, currentDay);
  const datesReady = validDates && rentalDateSelection.selected.every(Boolean);
  useEffect(() => {
    if (rentalDateSelection === initialDates.current) return;
    try {
      localStorage.setItem('cl-dates', JSON.stringify([pickup, ret]));
      if (datesReady) sessionStorage.setItem('cl-dates-confirmed', dateKey);
      else sessionStorage.removeItem('cl-dates-confirmed');
    } catch {}
  }, [rentalDateSelection, pickup, ret, dateKey, datesReady]);
  const dateGuidance = validDates
    ? 'Select a pickup and return date.'
    : !isCalendarDate(pickup) || !isCalendarDate(ret)
      ? 'Enter a pickup date and a return date.'
      : pickup < currentDay
        ? 'Choose a pickup date of today or later.'
        : ret <= pickup
          ? 'Choose a return date after the pickup date.'
          : 'Choose a rental period of 90 days or less.';
  const showCartBar = page === 'rent' || page === 'packages';
  const unitCount = cart.reduce((count, line) => count + line.quantity, 0);
  const accountName = [
    account?.profile?.id === user?.id ? account?.profile?.name : null,
    user?.user_metadata?.given_name,
    user?.user_metadata?.full_name,
    user?.user_metadata?.name,
  ]
    .find((value) => typeof value === 'string' && value.trim())
    ?.trim()
    .split(/\s+/, 1)[0];
  const accountLabel = user ? accountName || 'My Account' : 'Login';
  const cartQuantityControl = useCallback(
    function cartQuantityControl(
      product: { id: string; name: string; price?: number | string; category?: string },
      kind: string,
      quantity: number,
      full = false,
    ) {
      const matches = (line: { id: string; kind: string }) =>
        line.id === product.id && line.kind === kind;

      const maximum = 100;
      const units = full && !quantity ? Math.min(requestedUnits, Math.max(1, maximum)) : 1;
      const atLimit = quantity >= maximum;
      const datePopup = datesReady ? undefined : 'dialog';

      function increment() {
        if (!datesReady) {
          rentalDateDialog.current?.showModal();
          return;
        }
        if (atLimit) return;
        C((previous) => {
          const existing = previous.find(matches);
          if (!existing) return [...previous, { id: product.id, kind, quantity: units }];
          if (existing.quantity >= maximum) return previous;
          return previous.map((line) =>
            line === existing ? { ...line, quantity: line.quantity + 1 } : line,
          );
        });
        const added = quantity ? 1 : units;
        trackAddition(product, kind, added, days);
        if (!quantity && !showCartBar) N('Added to your cart.');
      }

      function decrement() {
        C((previous) => {
          const existing = previous.find(matches);
          if (!existing) return previous;
          if (existing.quantity <= 1) return previous.filter((line) => line !== existing);
          return previous.map((line) =>
            line === existing ? { ...line, quantity: line.quantity - 1 } : line,
          );
        });
      }

      if (quantity > 0)
        return (
          <div className="cart-quantity" role="group" aria-label={`Cart quantity for ${product.name}`}>
            <button
              type="button"
              aria-label={`Decrease quantity of ${product.name}`}
              onClick={decrement}
            >
              −
            </button>
            <output aria-live="polite" aria-label="Quantity in cart">
              {quantity}
            </output>
            <button
              type="button"
              aria-label={`Increase quantity of ${product.name}`}
              aria-haspopup={datePopup}
              title={
                !datesReady ? 'Choose rental dates' : atLimit ? 'Quantity limit reached' : 'Add one'
              }
              disabled={atLimit}
              onClick={increment}
            >
              +
            </button>
          </div>
        );

      return (
        <button
          type="button"
          className={full ? 'btn gold product-add' : 'btn gold cart-add-button'}
          data-needs-dates={!datesReady}
          aria-label={datesReady ? 'Add to cart' : 'Choose rental dates'}
          title={datesReady ? 'Add to cart' : 'Choose rental dates'}
          aria-haspopup={datePopup}
          disabled={atLimit}
          onClick={increment}
        >
          <CartIcon size={19} />
          {full && (datesReady ? 'Add to cart' : 'Choose dates')}
        </button>
      );
    },
    [requestedUnits, datesReady, days, showCartBar],
  );
  const wa = (text = '') => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(text)}`;
  const link = (href: string, text: string, cls = 'btn') => (
    <a href={href} className={cls}>
      {text}
    </a>
  );
  function confirmRentalDates() {
    if (!validDates) return;
    setRentalDateSelection((selection) => ({ ...selection, selected: [true, true] }));
    rentalDateDialog.current?.close();
  }
  function dates(compact = false) {
    function updateDate(index: 0 | 1, value: string) {
      setRentalDateSelection((selection) => {
        const dates: RentalDates = [...selection.dates];
        const selected: RentalDateSelection['selected'] = [...selection.selected];
        dates[index] = value;
        selected[index] = isCalendarDate(value);
        return { dates, selected };
      });
    }
    return (
      <div className="rental-date-fields">
        <label>
          Pickup date
          <input
            type="date"
            min={currentDay}
            value={pickup}
            onInput={(event) => updateDate(0, event.currentTarget.value)}
            onChange={(event) => updateDate(0, event.currentTarget.value)}
          />
        </label>
        <label>
          Return date
          <input
            type="date"
            min={nextDate(pickup >= currentDay && isCalendarDate(pickup) ? pickup : currentDay)}
            value={ret}
            onInput={(event) => updateDate(1, event.currentTarget.value)}
            onChange={(event) => updateDate(1, event.currentTarget.value)}
          />
        </label>
        {validDates && (
          <span className="rental-date-duration">
            {days} rental {days === 1 ? 'day' : 'days'}
          </span>
        )}
        {compact && !datesReady && validDates ? (
          <button type="button" className="date-confirm" onClick={confirmRentalDates}>
            Use these dates
          </button>
        ) : (
          <p className="rental-date-guidance" data-invalid={!validDates} aria-live="polite">
            {!datesReady && dateGuidance}
          </p>
        )}
      </div>
    );
  }

  const packageGear = useCallback(
    (packageId: string) => {
      const quantities = new Map<string, number>();
      for (const line of bundlesById.get(packageId)?.items ?? []) {
        quantities.set(line.item_id, (quantities.get(line.item_id) ?? 0) + line.quantity);
      }
      return Array.from(quantities, ([id, quantity]) => ({
        id,
        quantity,
        gear: gearById.get(id),
      }));
    },
    [bundlesById, gearById],
  );

  const packageContents = useCallback(
    function packageContents(bundle: { id: string; price: number }, preview = false) {
      const contents = packageGear(bundle.id);
      const complete = contents.length > 0 && contents.every((line) => line.gear);
      const savings = complete
        ? contents.reduce((sum, line) => sum + Number(line.gear.price) * line.quantity, 0) - bundle.price
        : 0;
      const visible = preview ? contents.slice(0, 3) : contents;
      const remaining = contents.length - visible.length;

      return (
        <div className="gear-package-info">
          {contents.length > 0 && (
            <>
              <p className="package-contents-heading">Included gear</p>
              <ul className="package-contents-list">
                {visible.map((line) => (
                  <li key={line.id}>
                    <span>{line.quantity} ×</span>
                    {line.gear ? (
                      <a href={rentalPath(line.gear)}>{line.gear.name}</a>
                    ) : (
                      <span>Unavailable gear</span>
                    )}
                  </li>
                ))}
              </ul>
              {remaining > 0 && <p className="muted">+{remaining} more in Details</p>}
            </>
          )}
          {!complete && <p>Package unavailable. Check back for updates to the included gear.</p>}
          {savings > 0 && (
            <p className="muted">Save {money(savings)} / day compared with separate rentals</p>
          )}
        </div>
      );
    },
    [packageGear],
  );

  const featuredPackages = useMemo(() => data.packages.filter((p: any) => p.featured), [data.packages]);
  const selectedCategory = categorySlug(cat);
  const categoryItems = useMemo(() => {
    if (page !== 'rent' || product) return [];
    return !cat
      ? data.catalog
      : data.catalog.filter((p: CardProduct) => categorySlug(p.category) === selectedCategory);
  }, [page, product, data.catalog, cat, selectedCategory]);
  const items = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return categoryItems
      .filter((p: CardProduct) => !normalizedQuery || p.name.toLowerCase().includes(normalizedQuery))
      .sort((a: any, b: any) =>
        sort === 'low'
          ? a.price - b.price
          : sort === 'high'
            ? b.price - a.price
            : sort === 'popular'
              ? Number(b.featured) - Number(a.featured)
              : String(b.created_at || '').localeCompare(String(a.created_at || '')),
      );
  }, [categoryItems, query, sort]);

  function cataloguePage() {
    const activeFilters = sort !== 'newest';
    function resetFilters() {
      K('');
      Q('');
      S('newest');
      if (location.pathname !== '/rent') history.pushState(null, '', '/rent');
    }
    return (
      <main className="catalogue">
        <div className="shop-title">
          <h1>
            {shopCategory ? categoryHeading(shopCategory) : 'Rent tents and camping gear in Kandy'}
          </h1>
          <a href="/packages">Compare packages ↗</a>
        </div>
        {shopCategory && <p className="category-intro">{categoryIntro(shopCategory, categoryItems)}</p>}
        <div className="shop-tools">
          {dates(true)}
          <div className="gear-search">
            <input
              type="search"
              aria-label="Search gear"
              placeholder="Search tents, stoves, bags…"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
            <button
              className="btn shop-filter"
              aria-expanded={filtersOpen}
              aria-controls="gear-filters"
              onClick={() => showFilters(!filtersOpen)}
            >
              Filters{activeFilters ? ' •' : ''}
            </button>
          </div>
        </div>
        <div id="gear-filters" hidden={!filtersOpen}>
          <div className="filter-options">
            <select aria-label="Sort gear" value={sort} onChange={(e) => S(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="popular">Featured first</option>
            </select>
            <button onClick={resetFilters}>Reset all</button>
          </div>
        </div>
        <nav className="category-strip" aria-label="Gear categories">
          <a
            href="/rent"
            aria-current={!cat ? 'page' : undefined}
            onClick={(event) => chooseCategory(event, '')}
          >
            All gear
          </a>
          {Array.from(shopCategories, ([slug, name]) => (
            <a
              key={slug}
              href={'/rent/' + slug}
              aria-current={selectedCategory === slug ? 'page' : undefined}
              onClick={(event) => chooseCategory(event, slug)}
            >
              {name}
            </a>
          ))}
        </nav>
        {!items.length && !data.loading && !data.unavailable ? (
          <div className="shop-empty">
            <h2>No matching gear</h2>
            <button className="btn" onClick={resetFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          cards(items, 'item', true)
        )}
        {featuredPackages.length > 0 && (
          <PackageSlider>{cardItems(featuredPackages, 'package', false)}</PackageSlider>
        )}
      </main>
    );
  }

  function productPage() {
    const isPackage = page === 'packages';
    const kind = isPackage ? 'package' : 'item';
    const listing = isPackage ? '/packages' : '/rent';
    const collection = isPackage ? data.packages : data.catalog;
    const item = collection.find((p: any) => p.id === product.id) || product;
    const inCart = cart.find((line) => line.kind === kind && line.id === item.id)?.quantity || 0;
    const count = inCart || requestedUnits;
    const related = collection.filter((p: any) => p.id !== item.id);
    if (!isPackage)
      related.sort(
        (a: any, b: any) => Number(b.category === item.category) - Number(a.category === item.category),
      );
    const photos = isPackage
      ? [
          item.image,
          ...(item.items ?? []).map((line: PackageLine) => gearById.get(line.item_id)?.images?.[0]),
        ]
      : item.images || [];
    return (
      <main className="gear-detail">
        <div className="detail-navigation">
          <a
            className="gear-back"
            href={listing}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                !document.referrer ||
                history.length < 2
              )
                return;
              const previous = new URL(document.referrer);
              if (
                previous.origin === location.origin &&
                (['/', listing, listing + '/'].includes(previous.pathname) ||
                  previous.pathname.startsWith('/packages/') ||
                  isCategoryPath(previous.pathname))
              ) {
                event.preventDefault();
                history.back();
              }
            }}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 12H4m7-7-7 7 7 7" />
            </svg>
            Back
          </a>
          <nav aria-label="Breadcrumb">
            <a href="/">Camping Lodge</a> / <a href={listing}>{isPackage ? 'Packages' : 'Rent gear'}</a>{' '}
            /{' '}
            {isPackage ? (
              item.name
            ) : shopCategories.has(categorySlug(item.category)) ? (
              <a href={'/rent/' + categorySlug(item.category)}>{item.category}</a>
            ) : (
              item.category
            )}
          </nav>
        </div>
        <div className="detail-layout">
          <ProductGallery
            key={item.id}
            name={item.name}
            images={photos}
            fallback={<Photo name={item.name} category={item.category} />}
          />
          <section className="detail-info">
            <div className="row space">
              <span className="eyebrow">Kandy · {isPackage ? 'Camping package' : item.category}</span>
            </div>
            <h1>{item.name}</h1>
            <p className="daily-rate">
              {money(item.price)} <small>per day</small>
            </p>
            {item.description && <p>{item.description}</p>}
            {isPackage && packageContents(item)}
            <div className="rental-panel">
              {dates(true)}
              {!inCart && (
                <div className="row space">
                  <span>Quantity</span>
                  <div className="unit-picker">
                    <button
                      aria-label="Decrease rental quantity"
                      disabled={count <= 1}
                      onClick={() => setRequestedUnits(count - 1)}
                    >
                      −
                    </button>
                    <output>{count}</output>
                    <button
                      aria-label="Increase rental quantity"
                      disabled={count >= 100}
                      onClick={() => setRequestedUnits(count + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
              {validDates && (
                <div className="row space" aria-live="polite">
                  <span>
                    Rental total · {count} × {days} {days === 1 ? 'day' : 'days'}
                  </span>
                  <strong>{money(item.price * days * count)}</strong>
                </div>
              )}
              {inCart ? (
                <div className="row space">
                  <span>In your cart</span>
                  {cartQuantityControl(item, kind, inCart, true)}
                </div>
              ) : (
                cartQuantityControl(item, kind, inCart, true)
              )}
              <small>Pickup in Kandy · Subject to confirmation</small>
            </div>
            <section className="spec-sheet">
              <h2>Specifications</h2>
              <dl>
                <dt>Category</dt>
                <dd>{isPackage ? 'Camping package' : item.category}</dd>
                <dt>Rental period</dt>
                <dd>1–90 days</dd>
              </dl>
              {item.specs && <p className="whitespace-pre-line">{item.specs}</p>}
              <a href={wa('Hello! Could you tell me more about ' + item.name + '?')}>
                Ask about this {isPackage ? 'package' : 'item'} ↗
              </a>
              {s.guide && (isPackage || categoryKey(item.category || '') === 'hiking') && (
                <p>
                  Want a local guide? <a href="/guide">See our guided treks from Kandy →</a>
                </p>
              )}
            </section>
          </section>
        </div>
        {!!related.length && (
          <section className="related-gear">
            <h2>{isPackage ? 'Related packages' : 'Related camping gear'}</h2>
            {cards(related.slice(0, 4), kind, true)}
          </section>
        )}
      </main>
    );
  }

  function cards(items: any[], kind = 'item', gridMode = false) {
    const packageList = kind === 'package' && gridMode;
    if (data.loading && !items.length) return <GearSkeleton />;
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
          aria-label={kind === 'package' ? 'Camping packages' : 'Camping gear products'}
          tabIndex={gridMode ? undefined : 0}
        >
          {cardItems(items, kind, gridMode)}
        </div>
      </div>
    );
  }

  const toggleFavorite = useCallback(
    (id: string, remove: boolean) =>
      run(async () => {
        await api('favorite', { id, remove });
        A(await api('account'));
      }),
    [api, run],
  );

  function cardItems(items: CardProduct[], kind: string, gridMode: boolean) {
    return items.map((p, index) => (
      <RentalCard
        key={p.id}
        p={p}
        kind={kind}
        gridMode={gridMode}
        priority={gridMode && !product && index < (kind === 'package' ? 1 : 2)}
        categoryLabel={p.category ? categories.get(categoryKey(p.category)) || p.category : 'Bundle'}
        signedIn={!!user}
        isFavorite={favorites.has(p.id)}
        toggleFavorite={toggleFavorite}
        packageContents={packageContents}
        quantity={quantities.get(kind + ':' + p.id) ?? 0}
        cartQuantityControl={cartQuantityControl}
      />
    ));
  }

  function formField(k: string, label: string, type = 'text', required = true) {
    return (
      <Field
        name={label}
        type={type}
        required={required}
        value={details[k]}
        onChange={(v) => set(k, v)}
      />
    );
  }
  function contactInfo() {
    return <VisitSection s={s} wa={wa} />;
  }
  async function startGoogleSignIn() {
    if (!auth || !googleSignInEnabled) return;
    setAuthError('');
    await run(async () => {
      const { data, error } = await auth.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: new URL('/account', location.origin).href,
          queryParams: { prompt: 'select_account' },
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
    if (!cartRestored || data.loading) return <GearSkeleton />;
    if (data.unavailable) return null;
    if (!cart.length)
      return (
        <main className="shop-empty">
          <h1>Your cart is empty</h1>
          <a href="/rent" className="btn gold">
            Browse rental gear →
          </a>
        </main>
      );
    const blocked = !datesReady
      ? 'Choose or confirm valid rental dates to continue.'
      : cart.some((line) => !get(line))
        ? 'Remove items that are no longer listed.'
        : cart.some(
              (line) => !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 100,
            )
          ? 'Enter a quantity between 1 and 100 for each item.'
          : '';
    return (
      <RentalCheckout
        customer={details}
        update={set}
        blocked={blocked}
        money={money}
        business={s.name}
        whatsapp={s.whatsapp}
        pickup={pickup}
        end={ret}
        dates={dates(true)}
        days={days}
        total={total}
        showHandover={s.show_handover === true}
        deliveryFee={Number(s.delivery_charge || 0)}
        deposit={s.deposit_enabled ? Number(s.deposit) : 0}
        address={s.address || defaults.address}
        map={s.map_url || s.map || defaults.map}
        lines={cart.map((line) => {
          const item = get(line);
          return {
            key: line.kind + ':' + line.id,
            name: item?.name || 'Unavailable item',
            missing: !item,
            analyticsItem: item && rentalItem(item, line.kind, line.quantity, days),
            included:
              line.kind === 'package'
                ? packageGear(line.id).map(({ gear, quantity }) => ({
                    name: gear?.name || 'Unavailable gear',
                    quantity,
                  }))
                : undefined,
            image: item?.images?.[0] || item?.image,
            price: Number(item?.price || 0),
            quantity: line.quantity,
            remove: () => C(cart.filter((other) => other !== line)),
            quantityInput: (
              <CartQuantityInput
                quantity={line.quantity}
                onQuantityChange={(quantity) => {
                  if (item && datesReady) trackAddition(item, line.kind, quantity - line.quantity, days);
                  C((previous) =>
                    previous.map((other) =>
                      other.kind === line.kind && other.id === line.id ? { ...other, quantity } : other,
                    ),
                  );
                }}
              />
            ),
          };
        })}
      />
    );
  }
  function login() {
    const registering = mode === 'register';
    const resetting = mode === 'reset';
    const updating = mode === 'update';
    const signingIn = mode === 'login';
    const title = registering
      ? 'Create an account'
      : resetting
        ? 'Reset your password'
        : updating
          ? 'Set a new password'
          : 'Welcome back';
    const submitLabel = registering
      ? 'Create account'
      : resetting
        ? 'Send reset link'
        : updating
          ? 'Save password'
          : 'Sign in';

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

    return (
      <section className={authStyles.panel} aria-labelledby="auth-heading">
        <div className={authStyles.header}>
          {!updating && (
            <div className={authStyles.switcher} role="group" aria-label="Account form">
              <button
                type="button"
                aria-pressed={registering}
                disabled={busy}
                onClick={() => changeMode('register')}
              >
                Sign up
              </button>
              <button
                type="button"
                aria-pressed={signingIn || resetting}
                disabled={busy}
                onClick={() => changeMode('login')}
              >
                Sign in
              </button>
            </div>
          )}
          <a className={authStyles.close} href="/" aria-label="Back to home">
            <svg
              viewBox="0 0 20 20"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m5 5 10 10M15 5 5 15" />
            </svg>
          </a>
        </div>

        <h1 id="auth-heading">{title}</h1>
        <p className={authStyles.help}>
          {registering
            ? 'Save your contact details and favourite gear. New WhatsApp rentals are managed separately.'
            : resetting
              ? 'Enter the email address you use to sign in.'
              : updating
                ? 'Choose a new password for your account.'
                : 'Sign in to manage your rentals and saved gear.'}
        </p>
        <form
          className={authStyles.form}
          onSubmit={(event) => {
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
              const handleEmailError = (error: { code?: string; status?: number } | null) => {
                if (!error) return false;
                if (error.code === 'over_email_send_rate_limit' || error.status === 429) {
                  setEmailRateLimited(true);
                  return true;
                }
                throw error;
              };
              if (registering) {
                const { data, error } = await auth.auth.signUp({
                  email,
                  password,
                  options: {
                    emailRedirectTo: redirectTo,
                    data: { contact_phone: contactPhone },
                  },
                });
                if (handleEmailError(error)) return;
                if (data.session) location.href = '/account';
                else N('Check your email to confirm your account.');
                return;
              }
              if (resetting) {
                const { error } = await auth.auth.resetPasswordForEmail(email, { redirectTo });
                if (!handleEmailError(error))
                  N('If an account uses this email address, check your inbox for a reset link.');
                return;
              }
              const result = updating
                ? await auth.auth.updateUser({ password })
                : await auth.auth.signInWithPassword({ email, password });
              if (result.error) throw result.error;
              location.href = page === 'admin' ? '/admin' : '/account';
            });
          }}
        >
          {!updating && (
            <label>
              Email address
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
                value={details.email}
                onChange={(event) => set('email', event.target.value)}
              />
            </label>
          )}
          {registering && (
            <label>
              Contact number
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="077 123 4567 or +94 77 123 4567"
                maxLength={24}
                required
                aria-invalid={signupError === 'phone'}
                aria-describedby={signupError === 'phone' ? 'signup-phone-error' : undefined}
                value={details.phone}
                onChange={(event) => {
                  set('phone', event.target.value);
                  setSignupError(null);
                }}
              />
              {signupError === 'phone' && (
                <span className={authStyles.error} id="signup-phone-error" role="alert">
                  Enter a valid contact number.
                </span>
              )}
            </label>
          )}
          {!resetting && (
            <>
              <div className={authStyles.passwordField}>
                <label htmlFor="auth-password">{updating ? 'New password' : 'Password'}</label>
                <button
                  className={authStyles.passwordToggle}
                  type="button"
                  aria-controls={registering ? 'auth-password auth-confirm-password' : 'auth-password'}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                >
                  {passwordVisible ? 'Hide password' : 'Show password'}
                </button>
                <input
                  id="auth-password"
                  name="password"
                  type={passwordVisible ? 'text' : 'password'}
                  autoComplete={signingIn ? 'current-password' : 'new-password'}
                  required
                  minLength={registering ? 8 : undefined}
                  aria-describedby={registering ? 'signup-password-hint' : undefined}
                  value={password}
                  onChange={(event) => {
                    PW(event.target.value);
                    setSignupError(null);
                  }}
                />
                {registering && (
                  <span className={authStyles.help} id="signup-password-hint">
                    Use at least 8 characters.
                  </span>
                )}
              </div>
              {registering && (
                <label>
                  Confirm password
                  <input
                    id="auth-confirm-password"
                    name="confirmPassword"
                    type={passwordVisible ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    aria-invalid={signupError === 'confirmPassword'}
                    aria-describedby={
                      signupError === 'confirmPassword' ? 'signup-confirm-error' : undefined
                    }
                    value={passwordConfirmation}
                    onChange={(event) => {
                      setPasswordConfirmation(event.target.value);
                      setSignupError(null);
                    }}
                  />
                  {signupError === 'confirmPassword' && (
                    <span className={authStyles.error} id="signup-confirm-error" role="alert">
                      Passwords don’t match.
                    </span>
                  )}
                </label>
              )}
            </>
          )}
          {signingIn && (
            <button
              className={authStyles.textButton}
              type="button"
              disabled={busy}
              onClick={() => changeMode('reset')}
            >
              Forgot password?
            </button>
          )}
          {(resetting || registering) && emailRateLimited && (
            <p className={authStyles.error} role="alert">
              Too many email requests. Please wait before trying again.
            </p>
          )}
          <button className={`btn gold ${authStyles.submit}`} disabled={busy || !auth}>
            {submitLabel}
          </button>
          {resetting && (
            <button
              className={authStyles.textButton}
              type="button"
              disabled={busy}
              onClick={() => changeMode('login')}
            >
              Back to sign in
            </button>
          )}
        </form>

        {auth && googleSignInEnabled && (signingIn || registering) && (
          <>
            <div className={authStyles.divider}>or</div>
            <button
              className={authStyles.google}
              type="button"
              disabled={busy}
              onClick={startGoogleSignIn}
            >
              <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.2 3.6l6.85-6.85C35.9 2.38 30.45 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.76 7.16l7.73 6C44.42 38 46.98 31.86 46.98 24.55Z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59A14.5 14.5 0 0 1 9.75 24c0-1.59.28-3.14.78-4.59l-7.98-6.19a24 24 0 0 0 0 21.56l7.98-6.19Z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.91-5.82l-7.73-6c-2.15 1.45-4.92 2.32-8.18 2.32-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                />
              </svg>
              Continue with Google
            </button>
          </>
        )}
        {registering && (
          <p className={authStyles.privacy}>
            Read our <a href="/privacy">Privacy policy</a>.
          </p>
        )}
        {!authConfigured && (
          <p className={authStyles.help} role="status">
            Account sign-in is currently unavailable.
          </p>
        )}
      </section>
    );
  }
  return (
    <>
      <div className="storefront-header">
        <header className="nav camping-nav">
          <a className="brand" href="/">
            <BrandLogo src={s.logo} alt="Camping Lodge logo" />
            {s.name}
          </a>
          <nav
            id="camping-mobile-navigation"
            className={'camping-nav-links' + (mobileMenuOpen ? ' is-open' : '')}
            aria-label="Main navigation"
          >
            {[
              ['', 'Home'],
              ['rent', 'Rent Items'],
              ['packages', 'Packages'],
              ...(s.buy_live ? [['buy', 'Buy']] : []),
              ...(s.guide ? [['guide', 'Guided Treks']] : []),
              ['contact', 'Contact'],
            ].map(([p, n]) => (
              <a
                key={p}
                href={'/' + p}
                aria-current={page === p ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
              >
                {n}
              </a>
            ))}
          </nav>
          <div className="row camping-nav-actions">
            <a
              className="cart-link"
              href="/cart"
              aria-label={`Shopping cart, ${unitCount} ${unitCount === 1 ? 'item' : 'items'}`}
            >
              <CartIcon size={22} />
              <span className="cart-count" key={unitCount}>
                {unitCount}
              </span>
            </a>
            <a
              href="/account"
              className="btn nav-login"
              aria-label={user && accountName ? `My account, ${accountName}` : accountLabel}
            >
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="7.5" r="4" />
                <path d="M4 21v-1a8 6 0 0 1 16 0v1" />
              </svg>
              <span dir="auto">{accountLabel}</span>
            </a>
            <button
              type="button"
              className="camping-menu-toggle"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-controls="camping-mobile-navigation"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              <span className="camping-menu-lines" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
          </div>
        </header>
        {showCartBar && unitCount > 0 && (
          <aside className="cart-dock">
            <a href="/cart" key={unitCount}>
              <CartIcon size={21} />
              <span aria-live="polite">
                {unitCount} {unitCount === 1 ? 'item' : 'items'} ·{' '}
                {validDates && cart.every((line) => get(line)) ? money(total) : 'Review cart'}
              </span>
              <strong>View cart →</strong>
            </a>
          </aside>
        )}
      </div>
      {authError && (
        <div className="notice" role="alert">
          {authError} <a href="/account">Go to account</a>{' '}
          <button onClick={() => setAuthError('')} aria-label="Dismiss sign-in error">
            ×
          </button>
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}{' '}
          <button onClick={() => N('')} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}
      {data.unavailable && (
        <div className="notice">
          <p role="status">The rental catalogue is temporarily unavailable.</p>
          <button type="button" onClick={() => retryCatalogue((attempt) => attempt + 1)}>
            Retry catalogue
          </button>
        </div>
      )}
      {data.demo && (
        <div className="text-center text-sm p-2 bg-cream">Demo catalogue · sample rental prices.</div>
      )}
      {page === '' ? (
        <main>
          <section className="hero">
            <AdventureVisual />
            <div className="wrap stack hero-copy">
              <h1>
                <span className="eyebrow hero-kicker">Camping gear rental · Kandy, Sri Lanka</span>Beyond
                <br />
                the <em>ordinary.</em>
              </h1>
              <p className="max-w-md">
                Rent tents and camping equipment in Kandy, Sri Lanka. Choose gear for your own trip or
                explore our ready-made packages.
              </p>
              <div className="row">
                {link('/rent', 'Browse rental gear', 'btn gold')}
                {link('/packages', 'View packages', 'btn outline')}
              </div>
            </div>
          </section>
          <div className="wrap">
            <HowItWorks cartIcon={<CartIcon size={24} />} />
            <section className="section stack">
              <div className="row space">
                <h2>Featured rental gear</h2>
                {link('/rent', 'Explore all', 'btn outline')}
              </div>
              {cards(data.catalog.filter((p: any) => p.featured))}
            </section>
            <section className="section stack">
              <h2>Explore categories</h2>
              <div className="gridcards category-mobile-grid">
                {Array.from(shopCategories, ([slug, name]) => (
                  <a className="paper" href={'/rent/' + slug} key={slug}>
                    <GearIcon category={name} className="category-icon" />
                    <h3>{name}</h3>
                  </a>
                ))}
              </div>
            </section>
            <section className="section stack">
              <h2>Ready-made adventures</h2>
              {cards(featuredPackages, 'package')}
            </section>
            <section className="section stack">
              <h2>Why Camping Lodge?</h2>
              <div className="gridcards">
                {[
                  'Quality gear',
                  'Affordable daily rentals',
                  'Based in Kandy',
                  'Easy WhatsApp booking',
                ].map((x) => (
                  <div className="paper" key={x}>
                    ✓ {x}
                  </div>
                ))}
              </div>
            </section>
            <GoogleReviews placeId={s.place_id} mapUrl={s.map_url || s.map} />
            <section className="section stack">
              <div className="row space">
                <div>
                  <p className="eyebrow">OUR FIELD JOURNAL</p>
                  <h2>Adventure gallery</h2>
                </div>
              </div>
              <AdventureGallery images={Array.isArray(s.gallery_images) ? s.gallery_images : []} />
            </section>
            {contactInfo()}
          </div>
        </main>
      ) : (
        <div
          role={page === 'packages' && !product ? 'main' : undefined}
          className={product || page === 'rent' ? 'wrap shop-page' : 'wrap stack'}
        >
          {product ? (
            productPage()
          ) : page === 'rent' ? (
            cataloguePage()
          ) : page === 'packages' ? (
            <>
              <h1>Camping gear rental packages in Kandy</h1>
              <p>
                Compare the gear included in each package and its daily rate in LKR. Choose your pickup
                and return dates to calculate your rental estimate.
              </p>
              {dates()}
              {cards(data.packages, 'package', true)}
            </>
          ) : cartPage ? (
            checkout()
          ) : page === 'buy' ? (
            <div className="paper stack">
              <p className="eyebrow">The next adventure</p>
              <h1>{s.buy_live ? 'Shop gear' : 'Coming soon'}</h1>
              <p>
                {s.buy_live
                  ? 'Contact us to purchase listed gear.'
                  : 'Own your adventure. Camping equipment sales are on the way.'}
              </p>
              {s.launch_date && <p>Planned launch: {s.launch_date}</p>}
              {s.buy_live ? (
                data.catalog
                  .filter((p: any) => p.sale_price != null)
                  .map((p: any) => (
                    <div className="row" key={p.id}>
                      {p.name} · {money(p.sale_price)}{' '}
                      {link(wa('I would like to buy ' + p.name), 'Enquire')}
                    </div>
                  ))
              ) : (
                <form
                  className="fields max-w-lg"
                  data-clarity-mask="True"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(async () => {
                      await api('subscribe', {
                        name: details.name,
                        contact: details.contact,
                        website: details.website,
                      });
                      N('You are on the notification list.');
                    });
                  }}
                >
                  {formField('name', 'Name')}
                  {formField('contact', 'Phone or email')}
                  <button className="btn" disabled={busy}>
                    Notify me
                  </button>
                </form>
              )}
            </div>
          ) : page === 'guide' ? (
            <>
              {children}
              {path === 'guide' && data.guides.length > 0 && (
                <details className="paper">
                  <summary className="cursor-pointer">Camping tips and guides</summary>

                  <GuideCards
                    guides={data.guides}
                    renderPhoto={(g) => <Photo src={g.image} name={g.title} category={g.category} />}
                  />
                </details>
              )}
            </>
          ) : ['about', 'privacy', 'refund', 'faq'].includes(page) ? (
            children
          ) : page === 'contact' ? (
            <main className="contact-page stack">
              <header className="contact-hero">
                <p className="eyebrow">KANDY · SRI LANKA / CONTACT</p>
                <h1>
                  Contact <em>us.</em>
                </h1>
                <p>
                  Every adventure begins with a conversation. Ask about gear, availability or your next
                  trip.
                </p>
                <div className="row contact-tags">
                  <span>✦ Rental enquiries</span>
                  <span>✦ Gear advice</span>
                  <span>✦ Pickup & delivery</span>
                </div>
              </header>
              <div className="contact-layout">
                <form
                  className="paper fields contact-form"
                  data-clarity-mask="True"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(async () => {
                      const x = await api('contact', {
                        name: details.name,
                        phone: details.phone,
                        email: details.email,
                        subject: details.subject,
                        message: details.message,
                        website: details.website,
                      });
                      N(
                        x.emailed
                          ? 'Message saved and emailed.'
                          : 'Message saved. Email notification is unavailable.',
                      );
                    });
                  }}
                >
                  <p className="eyebrow">GET IN TOUCH</p>
                  <h2>
                    Send us a <em>message.</em>
                  </h2>
                  {formField('name', 'Name')}
                  {formField('phone', 'Phone', 'tel', false)}
                  {formField('email', 'Email', 'email')}
                  {formField('subject', 'Subject')}
                  {formField('message', 'Message', 'textarea')}
                  <div className="hiddenfield" aria-hidden="true">
                    <input
                      tabIndex={-1}
                      value={details.website}
                      onChange={(e) => set('website', e.target.value)}
                      autoComplete="off"
                    />
                  </div>
                  <button className="btn gold" disabled={busy}>
                    Send message
                  </button>
                  {/* Build the prefilled link on click, so typed details never sit in the page where a recording could read them. */}
                  <a
                    className="btn outline"
                    href={wa()}
                    onClick={(e) => {
                      e.preventDefault();
                      const url = wa(
                        `${details.subject}\n${details.name}\n${details.phone}\n${details.message}`,
                      );
                      if (e.ctrlKey || e.metaKey || e.shiftKey)
                        window.open(url, '_blank', 'noopener,noreferrer');
                      else location.href = url;
                    }}
                  >
                    Send via WhatsApp
                  </a>
                </form>
                <aside className="stack">
                  <a
                    className="paper contact-whatsapp"
                    href={wa('Hello Camping Lodge! I have a rental question.')}
                  >
                    <span>WHATSAPP / DIRECT</span>
                    <h3>Let's plan your adventure ↗</h3>
                    <p>Ask about rental availability and packages.</p>
                  </a>
                  <div className="paper stack contact-card">
                    <p className="eyebrow">BUSINESS CONTACT</p>
                    <h3>{s.name}</h3>
                    <ContactDetails s={s} wa={wa} />
                  </div>
                  <div className="paper stack">
                    <p className="eyebrow">FOLLOW THE JOURNEY</p>
                    <SocialBadges s={s} />
                  </div>
                  <ContactLocationMap embed={s.map_embed} />
                </aside>
              </div>
              <VisitSection s={s} wa={wa} />
            </main>
          ) : page === 'reviews' ? (
            <>
              <GoogleReviews placeId={s.place_id} mapUrl={s.map_url || s.map} pageHeading />
            </>
          ) : page === 'admin' ? (
            !user ? (
              login()
            ) : !admin ? (
              <p>Admin access requires an assigned Owner or Staff role.</p>
            ) : (
              <AdminPanel
                admin={admin}
                settings={s}
                api={api}
                run={run}
                busy={busy}
                setAdmin={AD}
                setCatalogue={D}
                notify={N}
              />
            )
          ) : page === 'account' || page === 'login' ? (
            !user || mode === 'update' ? (
              login()
            ) : (
              <>
                <div className="row space">
                  <h2>My account</h2>
                  <button
                    className="btn outline"
                    onClick={() =>
                      run(async () => {
                        await auth?.auth.signOut();
                        location.href = '/';
                      })
                    }
                  >
                    Sign out
                  </button>
                </div>
                {account?.role && link('/admin', 'Admin dashboard')}
                <form
                  className="paper fields"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(async () => {
                      await api('profile', details);
                      A((prev: any) => ({
                        ...prev,
                        profile: { ...prev?.profile, id: user.id, name: details.name },
                      }));
                      N('Profile saved');
                    });
                  }}
                >
                  {formField('name', 'Name')}
                  {formField('phone', 'Phone', 'tel')}
                  {formField('address', 'Saved address', 'textarea', false)}
                  <button className="btn">Save profile</button>
                </form>
                {!!account?.orders?.length && <h3>Past website orders</h3>}
                {account?.orders?.map((o: any) => (
                  <div className="paper row space" key={o.id}>
                    <span>
                      CL-{o.number} · {o.status} · {money(o.total)}
                    </span>
                    <button
                      className="btn"
                      onClick={() => {
                        try {
                          const lines = reorderLines(o.lines, data.packages);
                          localStorage.setItem('cl-cart', JSON.stringify(lines));
                          location.href = '/cart';
                        } catch (e) {
                          N(e instanceof Error ? e.message : 'Could not rebuild your cart.');
                        }
                      }}
                    >
                      Reorder
                    </button>
                  </div>
                ))}
                <h3>Favorites</h3>
                {cards(
                  data.catalog.filter((p: any) =>
                    account?.favorites?.some((f: any) => f.item_id === p.id),
                  ),
                )}
              </>
            )
          ) : (
            children
          )}
        </div>
      )}
      <PremiumFooter s={s} wa={wa} />
      <FloatingChat href={wa('Hello Camping Lodge!')} />
      {/* At the end of the page so the page title is its first heading. As a modal, it still opens above everything. */}
      <dialog
        ref={rentalDateDialog}
        className="paper rental-date-dialog"
        aria-labelledby="rental-date-dialog-title"
      >
        <form
          className="fields"
          onSubmit={(event) => {
            event.preventDefault();
            confirmRentalDates();
          }}
        >
          <h2 id="rental-date-dialog-title">Choose valid rental dates</h2>
          {dates()}
          <div className="row rental-date-dialog-actions">
            <button
              type="button"
              className="btn outline"
              onClick={() => rentalDateDialog.current?.close()}
            >
              Close
            </button>
            <button type="submit" className="btn gold" disabled={!validDates}>
              Use these dates
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
