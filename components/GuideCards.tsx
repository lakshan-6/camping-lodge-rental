import type { ReactNode } from 'react';
import { getCampingGuide } from '../lib/camping-guides';

type Guide = { id?: string; title: string; content: string; category?: string; image?: string };

export default function GuideCards({ guides, renderPhoto }: {
  guides: Guide[];
  renderPhoto: (guide: Guide) => ReactNode;
}) {
  return (
    <div className="gridcards guide-grid">
      {guides.map((g, i) => {
        const guide = getCampingGuide(g.title, g.content);
        return (
          <article
            key={g.id || i}
            className="paper stack guide-card"
          >
            <div className="guide-card-media">
              {renderPhoto(g)}
            </div>

            <span className="badge">
              {g.category}
            </span>

            <h2 className="guide-card-title">
              {g.title}
            </h2>

            <details className="guide-card-details">
              <summary>Read guide</summary>

              {guide ? (
                <div className="guide-article">
                  {guide.sections.map(([heading, body]) => <section key={heading}>
                    <h3>{heading}</h3>
                    <p>{body}</p>
                  </section>)}
                  <ul className="guide-source-links">
                    {guide.sources.map(([label, url]) => <li key={url}><a href={url}>{label}</a></li>)}
                  </ul>
                </div>
              ) : <p className="whitespace-pre-wrap">{g.content}</p>}
            </details>
          </article>
        );
      })}
    </div>
  );
}
