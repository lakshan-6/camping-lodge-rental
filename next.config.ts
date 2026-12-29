import type { NextConfig } from 'next';

const storageOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const storageHost = /^https:\/\/([a-z0-9-]+\.supabase\.co)$/i.exec(storageOrigin ?? '')?.[1];

const config: NextConfig = {
  poweredByHeader: false,
  // The Provider.lk shared hosting account limits concurrent build processes.
  experimental: { cpus: 1 },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        { key: 'X-Frame-Options', value: 'DENY' },
        // The widget's sandboxed srcdoc inherits this policy. Leave script and
        // network origins unrestricted until all third-party flows are tested.
        { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'" },
      ],
    }, {
      source: '/catalogue/:file*.webp',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }, {
      source: '/hero/:file*.webp',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
    }];
  },
  images: {
    // Keep Next's standard widths and add an intermediate size for mobile cards.
    imageSizes: [32, 48, 64, 96, 128, 256, 384, 512],
    formats: ['image/webp'],
    localPatterns: [{pathname: '/logo.png', search: ''}, {pathname: '/treks/*.webp', search: ''}],
    minimumCacheTTL: 3600,
    remotePatterns: storageHost ? [{
      protocol: 'https',
      hostname: storageHost.toLowerCase(),
      port: '',
      pathname: '/storage/v1/object/public/gear/**',
      search: '',
    }] : [],
  },
};

export default config;
