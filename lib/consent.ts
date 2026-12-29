export const preferenceKey = 'cl-analytics-v1';
export type Choice = 'allow' | 'necessary';

export function preference(): Choice | null {
  try {
    const value = localStorage.getItem(preferenceKey);
    return value === 'allow' || value === 'necessary' ? value : null;
  } catch {
    return 'necessary';
  }
}

export function privateLocation(url: URL) {
  return (
    /^\/(admin|login|account)(\/|$)/i.test(url.pathname) ||
    /(?:^|[?#&])(?:access_token|refresh_token|token_hash|code|error)=/i.test(url.search + url.hash)
  );
}

export function pageFields(url: URL, referrer: string) {
  const safe = new URL(url.origin);
  safe.pathname = url.pathname;
  const category = url.searchParams.get('category');
  if (category && /^[a-z][a-z-]{0,48}$/i.test(category)) safe.searchParams.set('category', category);
  return {
    page_location: safe.href,
    page_referrer: referrer ? new URL(referrer).origin : undefined,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  };
}
