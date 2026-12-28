import { getImageProps } from 'next/image';
import catalogueImages from '../lib/catalogue-images.json';
import type { ComponentPropsWithoutRef } from 'react';

const storageOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '').toLowerCase();
const variants: Record<string, number[]> = catalogueImages;

type GearImageProps = Pick<ComponentPropsWithoutRef<'img'>, 'className' | 'draggable' | 'loading' | 'fetchPriority' | 'style' | 'onLoad'> & {
  src: string;
  alt: string;
  sizes: string;
  listing?: boolean;
};

export function GearImage({ src, alt, sizes, listing, loading = 'lazy', ...attributes }: GearImageProps) {
  // Keep externally linked photos, SVGs, and signed URLs working as supplied.
  const trekCover = /^\/treks\/[a-z0-9-]+\.webp$/i.test(src);
  const optimizable = trekCover || storageOrigin && src.startsWith(storageOrigin + '/storage/v1/object/public/gear/')
    && !/[?#]/.test(src) && /\.(?:jpe?g|png|webp|avif)$/i.test(src);

  if (!optimizable) return <img {...attributes} src={src} alt={alt} loading={loading} decoding="async" />;

  const displaySizes = loading === 'lazy' && attributes.className === 'photo' ? `auto, ${sizes}` : sizes;
  // Existing catalogue WebPs bypass cold image optimization after a release.
  // Admin uploads get new UUIDs and automatically use the normal image pipeline.
  const file = src.slice(src.lastIndexOf('/') + 1);
  const widths = listing && src === storageOrigin + '/storage/v1/object/public/gear/' + file && variants[file];
  if (widths && widths.length) {
    const image = (w: number) => `/catalogue/${file}-${w}.webp`;
    return <img {...attributes} alt={alt} width={1200} height={900} loading={loading}
      decoding="async" sizes={displaySizes} srcSet={widths.map(w => `${image(w)} ${w}w`).join(', ')}
      src={image(widths[0])} onError={({currentTarget}) => {
        if (!currentTarget.hasAttribute('srcset')) return;
        currentTarget.removeAttribute('srcset');
        currentTarget.src = src;
      }} />;
  }
  const { props } = getImageProps({ src, alt, sizes: displaySizes, width: 1200, height: trekCover ? 800 : 900, loading });
  return <img {...props} data-trek-src={trekCover ? src : undefined} {...attributes} />;
}
