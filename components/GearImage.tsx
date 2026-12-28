import { getImageProps } from 'next/image';
import type { ComponentPropsWithoutRef } from 'react';

const storageOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '').toLowerCase();

type GearImageProps = Pick<ComponentPropsWithoutRef<'img'>, 'className' | 'draggable' | 'loading' | 'fetchPriority' | 'style' | 'onLoad'> & {
  src: string;
  alt: string;
  sizes: string;
};

export function GearImage({ src, alt, sizes, loading = 'lazy', ...attributes }: GearImageProps) {
  // Keep externally linked photos, SVGs, and signed URLs working as supplied.
  const trekCover = /^\/treks\/[a-z0-9-]+\.webp$/i.test(src);
  const optimizable = trekCover || storageOrigin && src.startsWith(storageOrigin + '/storage/v1/object/public/gear/')
    && !/[?#]/.test(src) && /\.(?:jpe?g|png|webp|avif)$/i.test(src);

  if (!optimizable) return <img {...attributes} src={src} alt={alt} loading={loading} decoding="async" />;

  const { props } = getImageProps({ src, alt, sizes: loading === 'lazy' && attributes.className === 'photo' ? `auto, ${sizes}` : sizes, width: 1200, height: trekCover ? 800 : 900, loading });
  return <img {...props} data-trek-src={trekCover ? src : undefined} {...attributes} />;
}
