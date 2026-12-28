"use client";

import Script from "next/script";
import { preload, preconnect } from "react-dom";
import defaults from "../lib/defaults.json";
import styles from "./google-reviews.module.css";

import { useEffect, useRef, useState } from "react";

// Isolate the third-party script from site storage, account and checkout data.
function reviewDocument(listing: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(listing)) return "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <link rel="stylesheet" href="/reviews-slider.css"></head><body>
    <div data-rr-widget="google-reviews" data-rr-business-id="${listing}"
      data-rr-layout="grid" data-rr-max-reviews="5" data-rr-show-reviewer-name="true"
      data-rr-show-reviewer-picture="true" data-rr-show-date="true" data-rr-show-rating="true"
      data-rr-show-business-reply="false" data-rr-preview-text-length="150"
      data-rr-align-cards-by-height="false" data-rr-freemium="true"></div>
    <script>
      const root = document.querySelector('[data-rr-widget]');
      function report() {
        if (root.querySelector('.rr-widget-error')) parent.postMessage({reviewsHeight: 0}, '*');
        else if (!root.querySelector('.rr-widget-loading') && root.innerText.trim())
          parent.postMessage({reviewsHeight: Math.ceil(document.body.getBoundingClientRect().height)}, '*');
      }
      new ResizeObserver(report).observe(document.body);
      new MutationObserver(report).observe(root, {childList:true, subtree:true});
    </script>
    <script src="/reviews-slider.js"></script>
    <script src="https://dashboard.reviewrover.co/widgets/rr-widget.js" async></script>
    </body></html>`;
}

type Props = { mapUrl?: string; placeId?: string; pageHeading?: boolean };

function FullFeed({ onReady }: { onReady: (ready: boolean) => void }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = host.current;
    if (!root) return;
    // When the view allowance runs out, EmbedSocial returns an empty 150px iframe.
    const measure = () => onReady((root.querySelector("iframe")?.offsetHeight ?? 0) > 180);
    const resize = new ResizeObserver(measure);
    // Delegate fullscreen to the review viewer, including frames replaced by the widget.
    const allowViewer = () => {
      const frame = root.querySelector("iframe");
      if (frame && !frame.allowFullscreen) frame.allowFullscreen = true;
    };
    const frames = new MutationObserver(allowViewer);
    frames.observe(root, { childList: true, subtree: true });
    allowViewer();
    resize.observe(root);
    measure();
    return () => {
      resize.disconnect();
      frames.disconnect();
    };
  }, [onReady]);

  return <>
    <div ref={host} className={styles.feed}>
      <div className="embedsocial-hashtag" data-ref="61597ec2b84df270f1fce8907c75e7de148a3c14">
        <a className="feed-powered-by-es feed-powered-by-es-feed-img es-widget-branding"
          href="https://embedsocial.com/google-reviews-widget/" target="_blank" rel="noopener noreferrer">
          <img loading="lazy" src="https://embedsocial.com/cdn/icon/embedsocial-logo.webp" alt="EmbedSocial" />
          <span className="es-widget-branding-text">Embed Google reviews</span>
        </a>
      </div>
    </div>
    <Script id="EmbedSocialHashtagScript" src="https://embedsocial.com/cdn/ht.js" strategy="afterInteractive"
      onError={() => onReady(false)} />
  </>;
}

export default function GoogleReviews({ mapUrl, placeId, pageHeading = false }: Props) {
  const [fullFeed, setFullFeed] = useState(false);
  const Heading = pageHeading ? "h1" : "h2";
  const Container = pageHeading ? "main" : "section";
  if (pageHeading) {
    // On the short reviews page the footer background is visible on first paint.
    preload("/hero/footer.webp", { as: "image", fetchPriority: "high" });
    preconnect("https://dashboard.reviewrover.co");
    preconnect("https://embedsocial.com");
  }
  const listing = placeId?.trim() || defaults.place_id;
  const frame = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(false);
  const [height, setHeight] = useState(1);
  useEffect(() => {
    const target = frame.current;
    if (!target) return;
    let timeout: number;
    function receive(event: MessageEvent) {
      if (event.source !== target?.contentWindow || event.origin !== "null") return;
      const value = event.data?.reviewsHeight;
      if (!Number.isInteger(value) || value < 0 || value > 10000) return;
      clearTimeout(timeout);
      setHeight(value);
    }
    function start() {
      observer?.disconnect();
      window.addEventListener("message", receive);
      timeout = window.setTimeout(() => setHeight(0), 18000);
      setVisible(true);
    }
    const observer = typeof IntersectionObserver === "undefined" ? null :
      new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) start();
      }, { rootMargin: "240px" });
    if (pageHeading || !observer) start();
    else observer.observe(target);
    return () => {
      observer?.disconnect();
      clearTimeout(timeout);
      window.removeEventListener("message", receive);
    };
  }, [pageHeading]);
  const slider = height > 0 && <iframe hidden={fullFeed} ref={frame} className={styles.widget} style={{height, display: fullFeed ? "none" : "block"}}
    srcDoc={visible ? reviewDocument(listing) : undefined} title="Google reviews for Camping Lodge"
    referrerPolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" />;
  return (
    <Container id="google-reviews" aria-labelledby="google-reviews-heading" className={styles.section}>
      <header className={styles.header}>
        <Heading id="google-reviews-heading">{pageHeading ? "Camping Lodge customer reviews" :
          height ? "What our adventurers say" : "Camping Lodge on Google Maps"}</Heading>
      </header>
      {pageHeading ? <div className={styles.reviewSpace}>
        <div className={fullFeed ? undefined : styles.pending}><FullFeed onReady={setFullFeed} /></div>
        {slider}
        {!fullFeed && height <= 1 && <p role="status" className={styles.status}>
          {height === 1 ? "Loading reviews…" : "Reviews are available on Google Maps."}
        </p>}
      </div> : slider}
      <div className="row">
        {!pageHeading && <a href="/reviews" className="btn">View more reviews</a>}
        <a className="btn outline" href={mapUrl || defaults.map} target="_blank" rel="noopener noreferrer">Read reviews on Google Maps</a>
        <a className={styles.link} href={"https://search.google.com/local/writereview?placeid=" + encodeURIComponent(listing)}
          target="_blank" rel="noopener noreferrer">Write a Google review &#8599;</a>
      </div>
    </Container>
  );
}
