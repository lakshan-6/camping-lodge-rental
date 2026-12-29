'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  clarityExcludedPath,
  clarityId,
  gaId,
  isSessionKey,
  stopClarity,
  trackWhatsApp,
} from '../lib/analytics';
import { pageFields, preference, preferenceKey, privateLocation, type Choice } from '../lib/consent';
import styles from './Consent.module.css';

const pageSetup = (id: string) => `
(function () {
  if (localStorage.getItem('${preferenceKey}') !== 'allow') return;
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', ${JSON.stringify(id)}, ${JSON.stringify(pageFields(new URL(location.href), document.referrer)).replaceAll('<', '\\u003c')});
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
  if (localStorage.getItem('${preferenceKey}') !== 'allow' || !allowed() || window.clarity) return;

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
    if (stopped || !allowed() || localStorage.getItem('${preferenceKey}') !== 'allow') return;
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
  const [show, setShow] = useState(true);
  const [failed, setFailed] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const open = () => {
      document.getElementById('cl-saved-choice')?.remove();
      setShow(true);
    };
    const sync = () => {
      const choice = preference();
      if (choice === null && !privateLocation(new URL(location.href))) open();
      else setShow(false);
      if (choice !== 'allow') {
        stopClarity();
        if (gaId) Reflect.set(window, 'ga-disable-' + gaId, true);
        setEnabled(false);
        return;
      }
      if (privateLocation(new URL(location.href))) {
        setEnabled(false);
        return;
      }
      if (gaId) Reflect.set(window, 'ga-disable-' + gaId, false);
      setEnabled(true);
    };
    const changed = (e: StorageEvent) => {
      if (e.key === preferenceKey || e.key === null) sync();
    };
    sync();
    window.addEventListener('storage', changed);
    window.addEventListener('cl-preferences', open);
    window.addEventListener('pageshow', sync);
    return () => {
      window.removeEventListener('storage', changed);
      window.removeEventListener('cl-preferences', open);
      window.removeEventListener('pageshow', sync);
    };
  }, []);

  function choose(choice: Choice) {
    try {
      localStorage.setItem(preferenceKey, choice);
      setShow(false);
      if (choice === 'necessary') {
        stopClarity();
        if (gaId) Reflect.set(window, 'ga-disable-' + gaId, true);
        for (const cookie of document.cookie.split(';')) {
          const key = cookie.split('=')[0].trim();
          if (!/^(_ga(_\w+)?|_gid|_clck|_clsk)$/.test(key)) continue;
          for (const scope of ['', ';Domain=' + location.hostname, ';Domain=campinglodgelk.com']) {
            document.cookie = key + '=;Max-Age=0;Path=/' + scope;
          }
        }
        // Do not reload or discard unsaved form details.
        setEnabled(false);
      } else {
        // Initial consent checks disable GA. Clear that flag before the first
        // config command, including when consent changes without navigation.
        const allowed = !privateLocation(new URL(location.href));
        if (gaId) Reflect.set(window, 'ga-disable-' + gaId, !allowed);
        setEnabled(allowed);
      }
    } catch {
      stopClarity();
      if (gaId) Reflect.set(window, 'ga-disable-' + gaId, true);
      setEnabled(false);
      setFailed(true);
    }
  }

  const clarity = clarityId && !clarityExcludedPath(pathname) ? clarityId : undefined;

  useEffect(() => {
    if (!gaId && !clarityId) return;
    // WhatsApp links carry a prefilled message, so report only where the click happened.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest('a[href^="https://wa.me/"]');
      if (!link) return;
      const section = location.pathname.split('/')[1];
      trackWhatsApp(
        section === 'guide'
          ? 'trek'
          : section === 'contact'
            ? 'contact'
            : ['rent', 'packages'].includes(section)
              ? 'rental'
              : 'general',
      );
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

  if (!gaId && !clarityId) return null;
  return (
    <>
      {show && (
        <aside id="cl-consent" className={styles.panel} aria-label="Cookie preferences">
          <strong>Cookie preferences</strong>
          <p>
            Allow Google Analytics and Clarity cookies for statistics, heatmaps and session recordings?
            Change this in the footer.{' '}
            <a href="/privacy" target="_blank" rel="noreferrer">
              Privacy policy
            </a>
          </p>
          {failed ? (
            <p role="alert">Your browser blocked saving this choice. Optional tracking stays off.</p>
          ) : (
            <div>
              <button type="button" onClick={() => choose('necessary')}>
                Necessary only
              </button>
              <button type="button" onClick={() => choose('allow')}>
                Allow analytics
              </button>
            </div>
          )}
          <button
            type="button"
            className={styles.close}
            aria-label="Close cookie preferences"
            onClick={() => setShow(false)}
          >
            ×
          </button>
        </aside>
      )}
      {enabled && gaId && (
        <Script id="ga-setup" strategy="afterInteractive">
          {pageSetup(gaId)}
        </Script>
      )}
      {enabled && clarity && (
        <Script id="clarity-setup" strategy="afterInteractive">
          {claritySetup(clarity)}
        </Script>
      )}
    </>
  );
}
