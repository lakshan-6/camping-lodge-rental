import { isValidElement, type ReactNode } from 'react';
import { faqContent } from '../lib/faq';
import { publicPages, siteOrigin } from '../lib/seo';
import { businessId } from '../lib/structured-data';
import { JsonLd } from './JsonLd';

// Keep visible link text and conditional answers in sync with the FAQ.
function answerText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(answerText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return answerText(node.props.children);
  return '';
}

const types = { faq: 'FAQPage', about: 'AboutPage', contact: 'ContactPage' };

export function InformationSchema({ path, settings }: {
  path: string;
  settings: Parameters<typeof faqContent>[0];
}) {
  if (path !== 'faq' && path !== 'about' && path !== 'contact') return null;
  const [name, description] = publicPages[path];
  const url = siteOrigin + '/' + path;
  return <JsonLd data={{
    '@context': 'https://schema.org',
    '@type': types[path],
    '@id': url + '#webpage',
    url, name, description,
    isPartOf: { '@id': siteOrigin + '/#website' },
    about: { '@id': businessId },
    mainEntity: path === 'faq' ? faqContent(settings).sections.map(section => ({
      '@type': 'Question',
      name: section.title,
      acceptedAnswer: { '@type': 'Answer', text: answerText(section.body) },
    })) : { '@id': businessId },
  }} />;
}
