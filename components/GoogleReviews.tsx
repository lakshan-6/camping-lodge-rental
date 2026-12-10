"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { BrandIcon } from "./BrandSections";
import defaults from "../lib/defaults.json";
import styles from "./google-reviews.module.css";

type GoogleReview = {
  name?: string;
  rating?: number;
  text?: {text?: string};
  authorAttribution?: {displayName?: string; uri?: string};
};

type ReviewFeed = {
  reviews?: GoogleReview[];
  googleMapsUri?: string;
};

export default function GoogleReviews({feed, mapUrl}: {feed?: ReviewFeed; mapUrl?: string}) {
  const widget = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [widgetUnavailable, setWidgetUnavailable] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const reviews = feed?.reviews ?? [];

  useEffect(() => {
    const target = widget.current;
    if (!target) return;

    const timer = window.setTimeout(() => {
      if (!target.hasChildNodes()) setWidgetUnavailable(true);
    }, 8000);
    const observer = new MutationObserver(() => {
      if (target.hasChildNodes()) setWidgetUnavailable(false);
    });
    observer.observe(target, {childList: true});
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const viewport = preview.current;
    const widgetElement = widget.current;
    if (!viewport || !widgetElement || expanded) return;

    const update = () => setHasOverflow(viewport.scrollHeight > viewport.clientHeight + 1);
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(widgetElement);
    update();
    return () => observer.disconnect();
  }, [expanded]);

  return (
    <section
      id="google-reviews"
      aria-labelledby="google-reviews-heading"
      className={styles.section}
    >
      <header className={styles.header}>
        <h2 id="google-reviews-heading">What our adventurers say</h2>
        <a className={styles.link} href={feed?.googleMapsUri || mapUrl || defaults.map} target="_blank" rel="noopener noreferrer">
          Read reviews on Google Maps <BrandIcon name="arrow" />
        </a>
      </header>
      <div id="google-reviews-preview" ref={preview} className={expanded ? undefined : styles.preview}
        role="region" aria-label="Customer reviews" tabIndex={hasOverflow && !expanded ? 0 : undefined}>
        <div ref={widget} className="sk-ww-google-reviews" data-embed-id="25735013" />
      </div>
      {(hasOverflow || expanded) && <button className={styles.link} type="button" aria-expanded={expanded}
        aria-controls="google-reviews-preview" onClick={() => setExpanded(open => !open)}>
        {expanded ? 'Show fewer reviews' : 'Show full reviews'}
      </button>}
      <Script
        src="https://widgets.sociablekit.com/google-reviews/widget.js"
        strategy="afterInteractive"
        onError={() => setWidgetUnavailable(true)}
      />
      {widgetUnavailable && (reviews.length > 0 ? <>
        <p translate="no">Google Maps</p>
        <div className="gridcards">
          {reviews.map((review, index) => <article key={review.name ?? index} className="paper stack">
            <h3>{review.authorAttribution?.uri
              ? <a href={review.authorAttribution.uri} target="_blank" rel="noopener noreferrer">{review.authorAttribution.displayName || 'Google reviewer'}</a>
              : review.authorAttribution?.displayName || 'Google reviewer'}</h3>
            {typeof review.rating === 'number' && <p className="price">{review.rating} / 5</p>}
            {review.text?.text && <p>{review.text.text}</p>}
          </article>)}
        </div>
      </> : <p className="muted">Reviews are temporarily unavailable here. You can read them on Google Maps.</p>)}

    </section>
  );
}
