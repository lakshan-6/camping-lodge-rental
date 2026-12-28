import type { NextConfig } from 'next';

const storageOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const storageHost = /^https:\/\/([a-z0-9-]+\.supabase\.co)$/i.exec(storageOrigin ?? '')?.[1];

const config: NextConfig = {
  // The Provider.lk shared hosting account limits concurrent build processes.
  experimental: { cpus: 1 },
  async headers() {
    return [{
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
