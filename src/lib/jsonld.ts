import { SITE } from './site';

type JsonLd = Record<string, unknown>;

export interface OrgSettings {
  businessName: string;
  ownerName: string;
  legalName?: string | null;
  email: string;
  phone?: string | null;
  registeredAddress?: string | null;
  socials: { platform: string; url: string }[];
}

const abs = (path: string) => new URL(path, SITE.url).toString();
const ORG_ID = `${SITE.url}/#organization`;

export function organizationJsonLd(s: OrgSettings): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'ProfessionalService'],
    '@id': ORG_ID,
    name: s.businessName,
    ...(s.legalName ? { legalName: s.legalName } : {}),
    url: SITE.url,
    logo: abs('/favicon.svg'),
    image: abs('/og/home.png'),
    description: SITE.description,
    slogan: SITE.tagline,
    email: s.email,
    ...(s.phone ? { telephone: s.phone } : {}),
    founder: { '@type': 'Person', name: s.ownerName },
    address: {
      '@type': 'PostalAddress',
      ...(s.registeredAddress ? { streetAddress: s.registeredAddress } : {}),
      addressCountry: 'GB',
    },
    areaServed: { '@type': 'Country', name: 'United Kingdom' },
    sameAs: s.socials.map((x) => x.url),
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(crumbs: Crumb[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: abs(c.path),
    })),
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: { '@type': 'Answer', text: q.answer },
    })),
  };
}

export function articleJsonLd(a: {
  title: string;
  description: string;
  path: string;
  author: string;
  date: Date;
  image?: string;
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.description,
    mainEntityOfPage: abs(a.path),
    datePublished: a.date.toISOString(),
    author: { '@type': 'Person', name: a.author },
    publisher: { '@id': ORG_ID },
    image: abs(a.image ?? `/og${a.path}.png`),
  };
}

export function serviceJsonLd(s: { title: string; description: string; path: string }): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: s.title,
    description: s.description,
    url: abs(s.path),
    provider: { '@id': ORG_ID },
    areaServed: { '@type': 'Country', name: 'United Kingdom' },
  };
}
