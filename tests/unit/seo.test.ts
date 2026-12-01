import { describe, expect, it } from 'vitest';
import { canonicalUrl, ogImagePath, pageTitle, truncate } from '../../src/lib/seo';
import { breadcrumbJsonLd, faqJsonLd, articleJsonLd } from '../../src/lib/jsonld';

describe('seo helpers', () => {
  it('builds page titles', () => {
    expect(pageTitle()).toBe('QUALITEE | AI speed. Quality to a tee.');
    expect(pageTitle('Services')).toBe('Services | QUALITEE');
  });

  it('normalises canonical URLs', () => {
    expect(canonicalUrl('/services/?utm=x#top', 'https://example.co.uk')).toBe(
      'https://example.co.uk/services',
    );
    expect(canonicalUrl('/', 'https://example.co.uk')).toBe('https://example.co.uk/');
  });

  it('truncates on a word boundary', () => {
    const out = truncate('one two three four five', 12);
    expect(out).toBe('one two…');
    expect(out.length).toBeLessThanOrEqual(12);
    expect(truncate('short', 12)).toBe('short');
  });

  it('maps paths to OG images', () => {
    expect(ogImagePath('/')).toBe('/og/home.png');
    expect(ogImagePath('/services/test-automation/')).toBe('/og/services/test-automation.png');
  });
});

describe('json-ld', () => {
  it('numbers breadcrumb positions with absolute URLs', () => {
    const ld = breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'FAQ', path: '/faq' },
    ]);
    expect(ld['@type']).toBe('BreadcrumbList');
    expect((ld.itemListElement as { position: number; item: string }[])[1]).toMatchObject({
      position: 2,
      item: expect.stringMatching(/^https:\/\/.+\/faq$/),
    });
  });

  it('builds FAQPage and Article', () => {
    expect(faqJsonLd([{ question: 'Q', answer: 'A' }]).mainEntity).toHaveLength(1);
    const a = articleJsonLd({
      title: 'T',
      description: 'D',
      path: '/insights/t',
      author: 'X',
      date: new Date('2026-01-01'),
    });
    expect(a).toMatchObject({ '@type': 'Article', datePublished: '2026-01-01T00:00:00.000Z' });
  });
});
