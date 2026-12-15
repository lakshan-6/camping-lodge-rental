import type { NextConfig } from 'next';

const storageOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const storageHost = /^https:\/\/([a-z0-9-]+\.supabase\.co)$/i.exec(storageOrigin ?? '')?.[1];

const config: NextConfig = {
  // The Provider.lk shared hosting account limits concurrent build processes.
  experimental: { cpus: 1 },
  images: {
    formats: ['image/webp'],
    localPatterns: [{pathname: '/logo.png', search: ''}],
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
