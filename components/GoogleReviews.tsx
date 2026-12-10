"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { BrandIcon } from "./BrandSections";
import defaults from "../lib/defaults.json";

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
  const [widgetUnavailable, setWidgetUnavailable] = useState(false);
  const reviews = feed?.reviews ?? [];
  const hasReviews = reviews.length > 0;

  useEffect(() => {
    const target = widget.current;
    if (hasReviews || !target) return;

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
  }, [hasReviews]);

  return (
    <section
      id="google-reviews"
      aria-labelledby="google-reviews-heading"
      className="section stack"
    >
      <p className="eyebrow">REAL CAMPER EXPERIENCES</p>
      <h2 id="google-reviews-heading">What our adventurers say</h2>
      {hasReviews ? <>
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
      </> : <>
        <div ref={widget} className="elfsight-app-9b762f57-5104-4f71-bcf1-76ed8710a338"/>
        <Script src="https://elfsightcdn.com/platform.js" strategy="afterInteractive" onError={() => setWidgetUnavailable(true)} />
        {widgetUnavailable && <p className="muted">Reviews are temporarily unavailable here. You can read them on Google Maps.</p>}
      </>}

      <a
        className="btn outline"
        href={feed?.googleMapsUri || mapUrl || defaults.map}
        target="_blank"
        rel="noopener noreferrer"
      >
        Read reviews on Google Maps <span aria-hidden="true" className="inline-flex h-4 w-4"><BrandIcon name="arrow" /></span>
      </a>
    </section>
  );
}
