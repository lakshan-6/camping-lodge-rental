'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GearImage } from './GearImage';
import slides from './PhotoSlides.module.css';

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

function usePhotoSlides(count: number, name: string, enabled: boolean) {
  const [index, select] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const control = useRef<HTMLButtonElement>(null);
  const rotating = enabled && count > 1;
  const current = index < count ? index : 0;

  useEffect(() => {
    if (!rotating) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(motion.matches);
    update();
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, [rotating]);

  useEffect(() => {
    const button = control.current;
    if (!button || paused || !rotating || reducedMotion) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (entry.isIntersecting) {
        timer = window.setInterval(() => {
          if (!document.hidden) select(i => (i + 1) % count);
        }, 5000);
      }
    });
    observer.observe(button);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [count, rotating, paused, reducedMotion]);

  const toggle = rotating && !reducedMotion && (
    <button ref={control} type="button" className={slides.toggle}
      aria-label={`${paused ? 'Play' : 'Pause'} slideshow for ${name}`}
      onClick={() => setPaused(value => !value)}>
      <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
        <path d={paused ? 'M4 2v12l10-6z' : 'M3 2h4v12H3zM9 2h4v12H9z'}/>
      </svg>
    </button>
  );
  return {current, select, toggle, pause: () => setPaused(true)};
}

export function SlidingCover({images, name, className, priority, eager}: {
  eager: boolean;
  priority: boolean;
  images: string[]; name: string; className: string;
}) {
  const photos = Array.from(new Set(images));
  const {current, toggle} = usePhotoSlides(photos.length, name, true);
  return <div className={slides.frame}>
    <GearImage trekCard key={photos[current]} className={className} src={photos[current]} alt={name}
      loading={eager && current === 0 ? "eager" : "lazy"}
      fetchPriority={priority && current === 0 ? "high" : "auto"}
      sizes="(max-width:760px) min(92vw, 480px), (max-width:1360px) 46vw, 620px"/>
    {toggle}
  </div>;
}

export function ProductGallery({name, images, fallback, autoSlide = false}: {
  name: string; images: string[]; fallback: ReactNode; autoSlide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  const photos = Array.from(new Set(images.filter(Boolean)));
  const {current, select, toggle, pause} = usePhotoSlides(photos.length, name, autoSlide);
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
    <div className={autoSlide ? `gallery-main ${slides.frame}` : 'gallery-main'}>
      {photos.length ? <button className="expand-gear" type="button" aria-label={'Open full-screen photos of '+name}
        onClick={()=>{if (autoSlide) pause(); dialog.current?.showModal()}}>
        <GearImage key={photos[current]} src={photos[current]} alt={name}
        loading="eager" sizes="(max-width: 760px) 95vw, 48vw"/>
        <span aria-hidden="true">⤢ &nbsp; View larger</span>
      </button> : fallback}
      {toggle}
    </div>
    {photos.length > 1 && <div className="gallery-options" role="group" aria-label="Product photos">
      {photos.map((src,i) => <button key={src} onClick={()=>{if (autoSlide) pause(); select(i)}} aria-pressed={current===i}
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
