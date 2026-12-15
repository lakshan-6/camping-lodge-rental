'use client';

import { useRef, useState, type ReactNode } from 'react';
import { GearImage } from './GearImage';

// Only fetch the alternate on pointer intent, not for every card on mobile.
export function GearCover({images, name, children}: {
  images: string[]; name: string; children: ReactNode;
}) {
  const [preview, setPreview] = useState(false);
  const other = images.find(src => src && src !== images[0]);
  return <div className="gear-cover" onPointerEnter={event => {
    if (event.pointerType === 'mouse' && other) setPreview(true);
  }} onPointerLeave={()=>setPreview(false)}>
    {children}
    {preview && other && <GearImage className="gear-alternate" src={other}
      alt="" sizes="(max-width: 950px) 50vw, 340px" loading="eager"
      onLoad={event=>event.currentTarget.classList.add('is-loaded')}/>}
  </div>;
}

export function ProductGallery({name, images, fallback}: {
  name: string; images: string[]; fallback: ReactNode;
}) {
  const [index, select] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  const photos = Array.from(new Set(images.filter(Boolean)));
  const current = photos[index] ? index : 0;
  function move(step: number) {
    setZoom(false);
    select((current + step + photos.length) % photos.length);
  }
  function toggleZoom() {
    const pane = view.current;
    if (!pane) return;
    setZoom(!zoom);
    if (!zoom) requestAnimationFrame(() => {
      pane.scrollTo((pane.scrollWidth - pane.clientWidth)/2, (pane.scrollHeight - pane.clientHeight)/2);
    });
  }
  return <div className="product-gallery">
    <div className="gallery-main">
      {photos.length ? <button className="expand-gear" type="button" aria-label={'Open full-screen photos of '+name}
        onClick={()=>dialog.current?.showModal()}>
        <GearImage key={photos[current]} src={photos[current]} alt={name}
        loading="eager" sizes="(max-width: 760px) 95vw, 48vw"/>
        <span aria-hidden="true">⤢ &nbsp; View larger</span>
      </button> : fallback}
    </div>
    {photos.length > 1 && <div className="gallery-options" role="group" aria-label="Product photos">
      {photos.map((src,i) => <button key={src} onClick={()=>select(i)} aria-pressed={current===i}
        aria-label={'View photo '+(i+1)+' of '+photos.length}>
        <GearImage src={src} alt="" sizes="72px"/>
      </button>)}
    </div>}
    {photos.length > 0 && <dialog ref={dialog} className="photo-viewer" aria-label={name+' photos'}
      onClose={()=>setZoom(false)} onKeyDown={event=>{
        if (zoom || photos.length < 2) return;
        if (event.key==='ArrowLeft') move(-1);
        if (event.key==='ArrowRight') move(1);
      }}>
      <div className="viewer-bar"><strong>{name}</strong>
        <button type="button" onClick={()=>dialog.current?.close()}>Close ×</button>
      </div>
      <div className="viewer-pane" ref={view} data-zoom={zoom} tabIndex={0}>
        <button type="button" onClick={toggleZoom} aria-label={zoom?'Zoom out':'Zoom in'}>
          <GearImage src={photos[current]} alt={name} sizes={zoom?'200vw':'100vw'}/>
        </button>
      </div>
      <div className="viewer-bar">
        {photos.length>1 && <button type="button" aria-label="Previous photo" onClick={()=>move(-1)}>←</button>}
        <span aria-live="polite">{current+1} / {photos.length}</span>
        <button type="button" aria-pressed={zoom} onClick={toggleZoom}>{zoom?'Fit photo':'Zoom 2×'}</button>
        {photos.length>1 && <button type="button" aria-label="Next photo" onClick={()=>move(1)}>→</button>}
      </div>
    </dialog>}
  </div>;
}

export function GearSkeleton() {
  return <div className="gear-skeleton" role="status">
    <span className="sr-only">Loading rental gear…</span>
    {[1,2,3,4].map(i=><div key={i} aria-hidden="true"/>)}
  </div>;
}
