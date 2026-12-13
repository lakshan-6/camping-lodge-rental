import { useState, type ReactNode } from 'react';
import { GearImage } from './GearImage';

export function ProductGallery({name, images, fallback}: {
  name: string; images: string[]; fallback: ReactNode;
}) {
  const [index, select] = useState(0);
  const photos = Array.from(new Set(images.filter(Boolean)));
  const current = photos[index] ? index : 0;
  return <div className="product-gallery">
    <div className="gallery-main">
      {photos.length ? <GearImage key={photos[current]} src={photos[current]} alt={name}
        loading="eager" sizes="(max-width: 760px) 95vw, 48vw"/> : fallback}
    </div>
    {photos.length > 1 && <div className="gallery-options" role="group" aria-label="Product photos">
      {photos.map((src,i) => <button key={src} onClick={()=>select(i)} aria-pressed={current===i}
        aria-label={'View photo '+(i+1)+' of '+photos.length}>
        <GearImage src={src} alt="" sizes="72px"/>
      </button>)}
    </div>}
  </div>;
}

export function GearSkeleton() {
  return <div className="gear-skeleton" role="status">
    <span className="sr-only">Loading rental gear…</span>
    {[1,2,3,4].map(i=><div key={i} aria-hidden="true"/>)}
  </div>;
}
