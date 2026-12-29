import { getImageProps } from 'next/image';
import catalogueImages from '../lib/catalogue-images.json';
import covers from '../lib/trail-covers.json';
import trekImages from '../lib/trek-images.json';
import type { ComponentPropsWithoutRef } from 'react';

const storageOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '').toLowerCase();
const variants: Record<string, number[]> = catalogueImages;
const trekVariants: Record<string, number[]> = trekImages;

type GearImageProps = Pick<ComponentPropsWithoutRef<'img'>, 'className' | 'draggable' | 'loading' | 'fetchPriority' | 'style' | 'onLoad'> & {
  src: string;
  alt: string;
  sizes: string;
  listing?: boolean;
  trekCard?: boolean;
};

export function GearImage({ src, alt, sizes, listing, trekCard, loading = 'lazy', ...attributes }: GearImageProps) {
  // Keep externally linked photos, SVGs, and signed URLs working as supplied.
  const trekCover = /^\/treks\/[a-z0-9-]+\.webp$/i.test(src);
  const optimizable = trekCover || storageOrigin && src.startsWith(storageOrigin + '/storage/v1/object/public/gear/')
    && !/[?#]/.test(src) && /\.(?:jpe?g|png|webp|avif)$/i.test(src);

  if (!optimizable) return <img {...attributes} src={src} alt={alt} loading={loading} decoding="async" />;

  const displaySizes = loading === 'lazy' && attributes.className === 'photo' ? `auto, ${sizes}` : sizes;
  // Existing catalogue WebPs bypass cold image optimization after a release.
  // Admin uploads get new UUIDs and automatically use the normal image pipeline.
  const file = src.slice(src.lastIndexOf('/') + 1);
  const upload = src === storageOrigin + '/storage/v1/object/public/gear/' + file;
  const cover = trekCard && trekCover ? covers[file as keyof typeof covers] : undefined;
  const widths = cover?.sizes ?? (trekCard && upload ? trekVariants[file] : listing && upload && variants[file]);
  if (widths && widths.length) {
    const image = (w: number) => `/catalogue/${cover?.id ?? file}-${w}.webp`;
    return <img {...attributes} data-trek-src={trekCover ? src : undefined}
      alt={alt} width={1200} height={trekCover ? 800 : 900} loading={loading}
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
