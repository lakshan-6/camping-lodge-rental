'use client';

import { useEffect, useRef, useState } from 'react';
import { GearImage } from './GearImage';

type AdventureGalleryProps = { images?: string[] };
const TILE_COUNT = 6;
const SLIDE_DELAY = 4500;

export function AdventureGallery({ images = [] }: AdventureGalleryProps) {
  const photoUrls = images.map(src => typeof src === 'string' ? src.trim() : '').filter(Boolean);
  const photos = Array.from(new Set(photoUrls));
  const tileCount = Math.min(TILE_COUNT, photos.length);

  const gallery = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const target = gallery.current;
    if (!target) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(target);
    return () => observer.disconnect();
  }, [tileCount]);

  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const touchStartX = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  // Advance the collage independently of the lightbox.
  useEffect(() => {
    if (!visible || paused || reduceMotion || lightboxOpen || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setTick(old => old + 1);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [visible, paused, reduceMotion, lightboxOpen, photos.length]);

  // Automatically advance the lightbox, unless paused or reduced motion is on.
  useEffect(() => {
    if (!lightboxOpen || !autoPlay || reduceMotion || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setActivePhoto(i => (i + 1) % photos.length);
    }, SLIDE_DELAY);
    return () => window.clearInterval(timer);
  }, [lightboxOpen, autoPlay, reduceMotion, photos.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setLightboxOpen(false);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActivePhoto(i => (i + 1) % photos.length);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActivePhoto(i => (i - 1 + photos.length) % photos.length);
      } else if (event.key === 'Tab') {
        const focusable = Array.from(
          document.querySelectorAll<HTMLButtonElement>('.cl-gallery-lightbox button:not(:disabled)')
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = oldOverflow;
      window.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [lightboxOpen, photos.length]);

  const openLightbox = (index = 0) => {
    setActivePhoto(index);
    setAutoPlay(true);
    setLightboxOpen(true);
  };

  const move = (step: number) => {
    setActivePhoto(i => (i + step + photos.length) % photos.length);
  };

  // Four different photos remain visible simultaneously while the window rotates.
  const visibleCount = Math.min(4, photos.length);
  const visiblePhotos = Array.from({ length: visibleCount }, (_, offset) => {
    const photoIndex = (activePhoto + offset) % photos.length;
    return { src: photos[photoIndex], photoIndex };
  });

  if (photos.length === 0) {
    return (
      <div className="adventure-gallery-empty">
        <span className="eyebrow">FIELD JOURNAL / CAMPING LODGE</span>
        <h3>Our adventures, through the lens.</h3>
        <p>Adventure photos will appear here when uploaded from the Admin Dashboard.</p>
      </div>
    );
  }

  return (
    <div ref={gallery} className="adventure-gallery mobile-compact-gallery cl-ag" aria-label="Camping Lodge adventure photo gallery">
      <div className="adventure-collage" data-tile-count={tileCount}>
        {Array.from({ length: tileCount }, (_, tile) => {
          const photoIndex = (tick + tile) % photos.length;
          const src = photos[photoIndex];
          return (
            <div
              className={`adventure-tile adventure-tile-${tile + 1}`}
              key={tile}
            >
              <GearImage
                key={src}
                className="adventure-tile-image"
                src={src}
                alt={`Camping Lodge adventure photo ${photoIndex + 1}`}
                sizes="(max-width: 700px) 50vw, (max-width: 1200px) 50vw, 600px"
              />
              <span className="adventure-tile-overlay" aria-hidden="true" />
            </div>
          );
        })}
        <span className="adventure-gallery-stamp">EXPLORE · CAMP · REPEAT</span>
      </div>

      <div className="adventure-gallery-controls">
        <span>{photos.length} adventure photo{photos.length === 1 ? '' : 's'}</span>
        <div className="row cl-ag-actions">
          <button
            ref={openerRef}
            type="button"
            className="adventure-gallery-btn cl-ag-view-all"
            onClick={() => openLightbox(0)}
          >
            View all photos
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12 12 4M6 4h6v6" />
            </svg>
          </button>
          {photos.length > 1 && (
            <>
              <button
                type="button"
                className="adventure-gallery-btn cl-ag-desktop-action"
                onClick={() => setTick(t => t + 1)}
              >
                Next photo →
              </button>
              {!reduceMotion && (
                <button
                  type="button"
                  className="adventure-gallery-btn cl-ag-desktop-action"
                  onClick={() => setPaused(p => !p)}
                >
                  {paused ? 'Play' : 'Pause'}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {lightboxOpen && (
        <div
          className="cl-gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Camping Lodge adventure photo slideshow"
          onClick={event => {
            if (event.target === event.currentTarget) setLightboxOpen(false);
          }}
        >
          <div className="cl-gallery-dialog">
            <div className="cl-gallery-topbar">
              <span>ADVENTURE GALLERY · {visibleCount} PHOTOS · {activePhoto + 1} / {photos.length}</span>
              <button
                ref={closeButtonRef}
                type="button"
                className="cl-gallery-close"
                aria-label="Close photo gallery"
                onClick={() => setLightboxOpen(false)}
              >
                ✕
              </button>
            </div>

            <div
              className="cl-gallery-photo-frame cl-gallery-four-frame"
              onTouchStart={event => { touchStartX.current = event.touches[0].clientX; }}
              onTouchEnd={event => {
                if (touchStartX.current === null) return;
                const difference = event.changedTouches[0].clientX - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(difference) > 45) move(difference < 0 ? 1 : -1);
              }}
              onTouchCancel={() => { touchStartX.current = null; }}
            >
              <div className={`cl-gallery-four-grid cl-gallery-count-${visibleCount}`}>
                {visiblePhotos.map(({ src, photoIndex }) => (
                  <div className="cl-gallery-four-tile" key={`${photoIndex}-${src}`}>
                    <GearImage
                      src={src}
                      alt={`Camping Lodge adventure photo ${photoIndex + 1} of ${photos.length}`}
                      loading="eager"
                      sizes="(max-width: 700px) 50vw, 600px"
                      draggable={false}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="cl-gallery-bottom-bar">
              <button
                type="button"
                className="cl-gallery-icon-button"
                aria-label="Previous photo"
                onClick={() => move(-1)}
                disabled={photos.length <= 1}
              >
                ‹
              </button>
              <span className="cl-gallery-counter" aria-live="polite">
                {activePhoto + 1} / {photos.length}
              </span>
              <button
                type="button"
                className="cl-gallery-icon-button"
                aria-label="Next photo"
                onClick={() => move(1)}
                disabled={photos.length <= 1}
              >
                ›
              </button>
              {!reduceMotion && photos.length > 1 && (
                <button
                  type="button"
                  className="cl-gallery-play-button"
                  onClick={() => setAutoPlay(p => !p)}
                >
                  {autoPlay ? 'Ⅱ Pause' : '▶ Play'}
                </button>
              )}
            </div>
            <p className="cl-gallery-hint">Swipe to see the next set of photos</p>
          </div>
        </div>
      )}
    </div>
  );
}
