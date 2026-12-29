import './globals.css';
import './rentals.css';
import './checkout.css';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { settings } from '../lib/server';
import defaults from '../lib/defaults.json';
import { siteOrigin } from '../lib/seo';
import { preferenceKey } from '../lib/consent';
import { Analytics } from '../components/Analytics';

const manrope = localFont({
  src: './fonts/manrope-latin.woff2',
  variable: '--font-manrope',
  weight: '400 800',
  display: 'swap',
  preload: false,
});
const jakarta = localFont({
  src: './fonts/plusjakartasans-latin.woff2',
  variable: '--font-jakarta',
  weight: '500 800',
  display: 'swap',
});
const cormorant = localFont({
  src: './fonts/cormorantgaramond-latin.woff2',
  variable: '--font-cormorant',
  weight: '600',
  style: 'italic',
  display: 'swap',
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await settings().catch(() => defaults);
  // A logo uploaded in Admin is the browser icon. The built-in logo uses the small icon
  // files in public/, which are made from public/logo.png.
  const uploadedLogo = site.logo && !['/logo.svg', '/logo.png'].includes(site.logo) ? site.logo : undefined;
  return {
    metadataBase: new URL(siteOrigin),
    title: site.name,
    icons: uploadedLogo ?? {
      icon: [
        { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
        { url: '/icon.png', type: 'image/png', sizes: '192x192' },
      ],
      apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
    },
  };
}

// Run before hydration: a truncated bundle can prevent React itself from starting.
const recoverCatalogue = `(function () {
  if (location.pathname !== '/rent' && location.pathname !== '/rent/') return;
  function retry(event) {
    var src = event.target instanceof HTMLScriptElement ? event.target.src :
      event.error instanceof SyntaxError ? event.filename : '';
    if (!src || !src.startsWith(location.origin + '/_next/static/chunks/')) return;
    try {
      var key = 'cl-catalogue-script-retry';
      if (Date.now() - Number(sessionStorage.getItem(key)) < 60000) return;
      sessionStorage.setItem(key, String(Date.now()));
      location.reload();
    } catch {}
  }
  window.addEventListener('error', retry, true);
  window.addEventListener('load', function () {
    window.removeEventListener('error', retry, true);
  }, {once:true});
})();`;

// Hide the server-rendered prompt before first paint for returning visitors.
// The footer can reopen it. Never enable analytics from this pre-paint check.
const savedChoice = `(function () {
  try {
    if (!/^(allow|necessary)$/.test(localStorage.getItem('${preferenceKey}') || '') && !/^\\/(admin|login|account)(\\/|$)/.test(location.pathname)) return;
  } catch {}
  var style = document.createElement('style');
  style.id = 'cl-saved-choice';
  style.textContent = '#cl-consent{display:none}';
  document.head.appendChild(style);
})();`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${manrope.variable} ${jakarta.variable} ${cormorant.variable}`}>
    <head><script dangerouslySetInnerHTML={{__html:savedChoice}} /><script dangerouslySetInnerHTML={{__html: recoverCatalogue}} /></head>
    <body>{children}<Analytics /></body>
  </html>;
}
