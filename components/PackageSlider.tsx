'use client';

import { Children, useEffect, useRef, useState, type ReactNode } from 'react';

function slide(track: HTMLDivElement, direction: number) {
  const first = track.children[0];
  const second = track.children[1];
  const end = track.scrollWidth - track.clientWidth;
  if (!second || end <= 1) return;
  const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
  const left = direction > 0 && track.scrollLeft >= end - 1 ? 0
    : direction < 0 && track.scrollLeft <= 1 ? end
    : track.scrollLeft + direction * step;
  track.scrollTo({left, behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
}

export function PackageSlider({children}: {children: ReactNode}) {
  const count = Children.count(children);
  const track = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!track.current || count < 2) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPlaying(!motion.matches);
    update();
    motion.addEventListener('change', update);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold:0.15});
    observer.observe(track.current);
    return () => {
      motion.removeEventListener('change', update);
      observer.disconnect();
    };
  }, [count]);

  useEffect(() => {
    if (!playing || hovered || !visible || count < 2) return;
    const timer = window.setInterval(() => {
      if (track.current && !document.hidden) slide(track.current, 1);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [playing, hovered, visible, count]);

  function move(direction: number) {
    setPlaying(false);
    if (track.current) slide(track.current, direction);
  }

  return <section className="adventure-slider gear-swipe-mode" aria-labelledby="adventures-title" aria-roledescription="carousel">
    <div className="adventure-heading">
      <h2 id="adventures-title">Ready-made adventures</h2>
      {count > 1 && <div className="adventure-controls">
        <button type="button" aria-label="Previous package" onClick={() => move(-1)}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>
        </button>
        <button type="button" aria-label={playing ? 'Pause package slideshow' : 'Play package slideshow'}
          onClick={() => setPlaying(value => !value)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" stroke="none">
            <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 4v16l14-8z'}/>
          </svg>
        </button>
        <button type="button" aria-label="Next package" onClick={() => move(1)}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>
        </button>
      </div>}
    </div>
    <div className="gear-grid" ref={track} data-count={count} role="group" aria-label="Camping packages"
      tabIndex={count > 1 ? 0 : undefined}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={() => setPlaying(false)}
      onFocus={() => setPlaying(false)}
      onKeyDown={event => {
        if (event.target !== event.currentTarget || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        move(event.key === 'ArrowRight' ? 1 : -1);
      }}>
      {children}
    </div>
  </section>;
}
