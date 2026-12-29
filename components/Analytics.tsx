'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { clarityExcludedPath, clarityId, gaId, isSessionKey, stopClarity, trackWhatsApp } from '../lib/analytics';

// Report the page without its fragment or query, except a category slug. Sign-in
// returns put Supabase tokens and codes in the URL; they must not reach Google.
const pageSetup = (id: string) => `
(function () {
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  window.gtag = gtag;
  gtag('js', new Date());
  var url = new URL(location.href), kept = new URLSearchParams();
  var category = url.searchParams.get('category');
  if (category && /^[a-z][a-z-]{0,48}$/i.test(category)) kept.set('category', category);
  gtag('config', ${JSON.stringify(id)}, {
    page_location: url.origin + url.pathname + (kept.toString() ? '?' + kept : ''),
    page_referrer: document.referrer ? new URL(document.referrer).origin : undefined
  });
  // Avoid the automatic Next Script preload competing with the hero and hydration.
  var tag = document.createElement("script");
  tag.async = true;
  tag.fetchPriority = "low";
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + ${JSON.stringify(id)};
  document.head.appendChild(tag);
})();`;

// Clarity records the screen, so it records guests only: a signed-in visitor's name and
// profile appear across the site. It also stays off when a sign-in token or code is in
// the URL. Every page change on this site is a full page load, so checking once is enough.
const claritySetup = (id: string) => `
(function () {
  function allowed() {
    var query = new URLSearchParams(location.search);
    if (/(access|refresh)_token=|error=/.test(location.hash) || query.has('code') || query.has('token_hash')) return false;
    try {
      for (var n = 0; n < localStorage.length; n++) if (/^sb-.+-auth-token$/.test(localStorage.key(n) || '')) return false;
    } catch (e) { return false; }
    return true;
  }
  if (!allowed() || window.clarity) return;

  // Queue event names immediately. Recheck auth if a sign-in happens before idle.
  var stopped = false, started = false;
  function queue(command) {
    if (command === 'stop') stopped = true;
    (queue.q = queue.q || []).push(arguments);
  }
  window.clarity = queue;
  var triggers = ['pointerdown', 'keydown', 'scroll', 'click'];
  function start() {
    if (started) return;
    started = true;
    triggers.forEach(function (type) { window.removeEventListener(type, start, true); });
    if (stopped || !allowed()) return;
    var tag = document.createElement('script');
    tag.async = true;
    tag.fetchPriority = 'low';
    tag.src = 'https://www.clarity.ms/tag/' + ${JSON.stringify(id)};
    document.head.appendChild(tag);
  }
  triggers.forEach(function (type) { window.addEventListener(type, start, { capture: true, passive: true }); });
  if (window.requestIdleCallback) window.requestIdleCallback(start, {timeout: 600});
  else setTimeout(start, 0);
})();`;

export function Analytics() {
  const pathname = usePathname() || '/';
  const clarity = clarityId && !clarityExcludedPath(pathname) ? clarityId : undefined;

  useEffect(() => {
    if (!gaId && !clarityId) return;
    // WhatsApp links carry a prefilled message, so report only where the click happened.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest('a[href^="https://wa.me/"]');
      if (!link) return;
      const section = location.pathname.split('/')[1];
      trackWhatsApp(section === 'guide' ? 'trek' : section === 'contact' ? 'contact'
        : ['rent','packages'].includes(section) ? 'rental' : 'general');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    if (!clarity) return;
    // A sign-in in another tab reaches this page as a storage event, and the site then shows the
    // visitor's name here. Stop recording first: the site loads its sign-in code only after this.
    const onStorage = (event: StorageEvent) => {
      if (event.newValue && isSessionKey(event.key)) stopClarity();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [clarity]);

  if (!gaId && !clarity) return null;
  return <>
    {gaId && <Script id="ga-setup" strategy="afterInteractive">{pageSetup(gaId)}</Script>}
    {clarity && <Script id="clarity-setup" strategy="afterInteractive">{claritySetup(clarity)}</Script>}
  </>;
}
