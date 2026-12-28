'use client';

import { useCallback, useEffect, useState } from 'react';

const slides = [
  { name: 'Into the forest', alt: 'Lantern-lit tent among misty green trees' },
  { name: 'Above the clouds', alt: 'Camping tent overlooking forested hills at sunrise' },
  { name: 'Under the stars', alt: 'Warm tent and campfire in a woodland at dusk' },
  { name: 'Beyond the ordinary', alt: 'Premium camping experience surrounded by nature' },
];

export function AdventureVisual() {
  const [slideshow, setSlideshow] = useState({ active: 0, requested: 0, loaded: [0] });
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [hidden, setHidden] = useState(false);
  const { active, requested, loaded } = slideshow;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReduced(media.matches);
    const updateVisibility = () => setHidden(document.hidden);
    updateMotion();
    updateVisibility();
    media.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      media.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  const go = useCallback((index: number) => {
    const next = (index + slides.length) % slides.length;
    setSlideshow(previous => ({
      ...previous,
      requested: next,
      active: previous.loaded.includes(next) ? next : previous.active,
    }));
  }, []);

  useEffect(() => {
    if (paused || reduced || hidden || requested !== active) return;
    const timer = window.setTimeout(() => go(active + 1), 6500);
    return () => window.clearTimeout(timer);
  }, [active, requested, paused, reduced, hidden, go]);

  return (
    <div className="photo-stage" role="region" aria-label="Camping inspiration slideshow">
      <div className="photo-layers">
        {slides.map((slide, index) => (
          <div key={slide.name} className={index === active ? 'photo-slide is-current' : 'photo-slide'} aria-hidden={index !== active}>
            {(index === active || index === requested || loaded.includes(index)) && (
              <picture>
                <source media="(max-width: 640px)" srcSet={'/hero/camp-' + (index + 1) + '-mobile.webp'} />
                <img
                  width={1920}
                  height={index === 1 ? 1080 : 1280}
                  src={'/hero/camp-' + (index + 1) + '.webp'}
                  alt={slide.alt}
                  decoding="async"
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  onLoad={() => setSlideshow(previous => previous.loaded.includes(index) ? previous : {
                    ...previous,
                    loaded: [...previous.loaded, index],
                    active: previous.requested === index ? index : previous.active,
                  })}
                  onError={() => setSlideshow(previous => previous.requested === index
                    ? { ...previous, requested: previous.active } : previous)}
                />
              </picture>
            )}
          </div>
        ))}
      </div>
      <div className="photo-shade" />
      <div className="photo-caption"><span>CAMPING INSPIRATION</span><strong>{slides[active].name}</strong></div>
      <div className="photo-controls" aria-label="Slideshow controls">
        <button type="button" onClick={() => go(requested - 1)} aria-label="Previous image">‹</button>
        <div className="photo-dots">
          {slides.map((slide, index) => (
            <button type="button" key={slide.name} aria-label={'Show ' + slide.name} aria-pressed={index === active}
              onClick={() => go(index)} className={index === active ? 'active' : ''} />
          ))}
        </div>
        <button type="button" onClick={() => go(requested + 1)} aria-label="Next image">›</button>
        {!reduced && (
          <button type="button" onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}>
            {paused ? '▶' : 'Ⅱ'}
          </button>
        )}
      </div>
    </div>
  );
}

const paths:Record<string,string>={Tents:'M3 19 12 4l9 15H3Zm9-15v15m0-7-4 7', 'Sleeping Bags':'M8 7a4 4 0 0 1 8 0v13H8V7Zm0 5h8m-8 4h8', 'Cooking Gear':'M4 13h16l-2 7H6l-2-7Zm-2 0h20M9 10c-3-3 3-4 0-7m6 7c-3-3 3-4 0-7', Lighting:'M9 3h6v4l4 4v9H5v-9l4-4V3Zm-4 9h14m-7 0v8', Backpacks:'M8 7V5a4 4 0 0 1 8 0v2M6 7h12l2 13H4L6 7Zm2 7h8v6', Furniture:'M5 3v10h14M5 13l-2 8m14-8 3 8M7 8h10v5', Accessories:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4 6-2 6-6 2 2-6 6-2Z'};
export function GearIcon({category,className=''}:{category?:string,className?:string}){return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[category||'']||paths.Tents}/></svg>}
