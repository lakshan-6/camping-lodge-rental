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

export default function GoogleReviews({feed, mapUrl, pageHeading = false}: {feed?: ReviewFeed; mapUrl?: string; pageHeading?: boolean}) {
  const widget = useRef<HTMLDivElement>(null);
  const [widgetUnavailable, setWidgetUnavailable] = useState(false);
  const reviews = feed?.reviews ?? [];
  const Heading = pageHeading ? 'h1' : 'h2';

  useEffect(() => {
    const target = widget.current;
    if (!target) return;

    const timer = window.setTimeout(() => {
      if (!target.querySelector('iframe')) setWidgetUnavailable(true);
    }, 8000);
    const observer = new MutationObserver(() => {
      if (target.querySelector('iframe')) setWidgetUnavailable(false);
    });
    observer.observe(target, {childList: true, subtree: true});
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <section
      id="google-reviews"
      aria-labelledby="google-reviews-heading"
      className={styles.section}
    >
      <header className={styles.header}>
        <Heading id="google-reviews-heading">{pageHeading ? 'Camping Lodge customer reviews' : 'What our adventurers say'}</Heading>
        <a className={styles.link} href={feed?.googleMapsUri || mapUrl || defaults.map} target="_blank" rel="noopener noreferrer">
          Read reviews on Google Maps <BrandIcon name="arrow" />
        </a>
      </header>
      <div className={styles.widget} role="region" aria-label="Customer reviews">
        <div ref={widget} className="embedsocial-hashtag" data-ref="61597ec2b84df270f1fce8907c75e7de148a3c14">
          <a className="feed-powered-by-es feed-powered-by-es-feed-img es-widget-branding"
            href="https://embedsocial.com/google-reviews-widget/" target="_blank" rel="noopener noreferrer" title="Embed Google reviews">
            <img src="https://embedsocial.com/cdn/icon/embedsocial-logo.webp" alt="EmbedSocial" />
            <span className="es-widget-branding-text">Embed Google reviews</span>
          </a>
        </div>
        <Script id="EmbedSocialHashtagScript" src="https://embedsocial.com/cdn/ht.js" strategy="afterInteractive"
          onError={() => setWidgetUnavailable(true)} />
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
      </div>
    </section>
  );
}
