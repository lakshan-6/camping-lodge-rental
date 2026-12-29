'use client';
import { useEffect, useRef } from 'react';
import { BrandIcon } from './BrandSections';
export function FloatingChat({ href }: { href: string }) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const button = link.current;
    if (!button || !('IntersectionObserver' in window)) return;
    // Observe only the corner occupied by chat. No scroll handler or per-frame layout reads.
    const controls = [
      '.hero-copy .row a',
      '.photo-controls',
      '.gear-search',
      '.gear-card-actions',
      '.product-add',
      '.cart-quantity',
      '.booking-summary',
      '.booking-line-actions',
      '.date-confirm',
      '.customer-field',
      '.handover',
      'input',
      'textarea',
      'select',
      'form .btn',
    ].join(',');
    let observer: IntersectionObserver;
    const covered = new Set<Element>();
    const measure = () => {
      observer?.disconnect();
      covered.clear();
      button.removeAttribute('data-covered');
      const { top, left } = button.getBoundingClientRect();
      observer = new IntersectionObserver(
        (entries, source) => {
          if (source !== observer) return;
          for (const entry of entries) {
            if (entry.isIntersecting && entry.target.isConnected) covered.add(entry.target);
            else covered.delete(entry.target);
          }
          button.toggleAttribute('data-covered', covered.size > 0);
        },
        { rootMargin: `-${Math.max(0, top - 6)}px 0px 0px -${Math.max(0, left - 6)}px` },
      );
      document.querySelectorAll(controls).forEach((el) => observer.observe(el));
    };
    measure();
    const changes = new MutationObserver((records) => {
      for (const el of covered) if (!el.isConnected) covered.delete(el);
      button.toggleAttribute('data-covered', covered.size > 0);
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(controls)) observer.observe(node);
          node.querySelectorAll(controls).forEach((el) => observer.observe(el));
        }
      }
    });
    changes.observe(document.body, { subtree: true, childList: true });
    window.addEventListener('resize', measure);
    return () => {
      changes.disconnect();
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return (
    <a
      ref={link}
      className="wa wa-icon"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Camping Lodge on WhatsApp"
      title="Chat on WhatsApp"
    >
      <BrandIcon name="whatsapp" />
    </a>
  );
}
