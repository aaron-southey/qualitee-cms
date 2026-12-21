import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { ICON_NAMES } from './lib/icon-names';
import { E164_REGEX } from './lib/whatsapp';

const singleton = (name: string) => glob({ pattern: `${name}.yaml`, base: './src/content/singletons' });
const yamlDir = (dir: string) => glob({ pattern: '*.yaml', base: `./src/content/${dir}` });

const optionalUrl = z.union([z.url(), z.literal('')]).nullish();

const settings = defineCollection({
  loader: singleton('settings'),
  schema: z.object({
    businessName: z.string(),
    ownerName: z.string(),
    legalName: z.string().nullish().default(''),
    email: z.email(),
    phone: z.string().nullish().default(''),
    // Optional: every WhatsApp link is hidden while this is blank.
    whatsappNumber: z
      .union([
        z.string().regex(E164_REGEX, 'WhatsApp number must be E.164, e.g. +447700900000'),
        z.literal(''),
      ])
      .nullish()
      .default(''),
    whatsappPrefill: z.string(),
    officeHours: z.string(),
    responseTime: z.string(),
    socials: z.array(z.object({ platform: z.string(), url: z.url() })).default([]),
    companyRegNo: z.string().nullish().default(''),
    registeredAddress: z.string().nullish().default(''),
    icoNumber: z.string().nullish().default(''),
    calUrl: optionalUrl,
    setupMode: z.boolean().default(false),
    setupMessage: z
      .string()
      .default(
        'We are still setting things up. Your details have been saved, and we will reply to you personally by email.',
      ),
  }),
});

const home = defineCollection({
  loader: singleton('home'),
  schema: z.object({
    hero: z.object({
      eyebrow: z.string(),
      headline: z.string(),
      subheadline: z.string(),
      primaryCta: z.string(),
      secondaryCta: z.string(),
    }),
    proofPoints: z.array(z.object({ value: z.string(), label: z.string() })),
    stack: z.array(z.string()).default([]),
    valueProps: z.array(z.object({ title: z.string(), body: z.string(), icon: z.enum(ICON_NAMES) })),
    howItWorks: z.object({
      title: z.string(),
      intro: z.string(),
      steps: z.array(z.object({ actor: z.enum(['ai', 'human']), title: z.string(), body: z.string() })),
    }),
    foundingOffer: z.object({ title: z.string(), body: z.string(), button: z.string() }).nullish(),
    process: z.array(
      z.object({ title: z.string(), body: z.string(), engagement: reference('engagements').nullish() }),
    ),
    logos: z.array(z.object({ name: z.string() })).default([]),
    featuredCaseStudy: reference('caseStudies').nullish(),
    cta: z.object({ title: z.string(), body: z.string(), button: z.string() }),
  }),
});

const about = defineCollection({
  loader: singleton('about'),
  schema: ({ image }) =>
    z.object({
      founderName: z.string(),
      founderRole: z.string(),
      intro: z.string(),
      story: z.string(),
      photo: image().nullish(),
      photoAlt: z.string(),
      summary: z.string(),
      sectors: z.string().nullish().default(''),
      highlights: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      credentials: z.array(z.string()),
      principles: z.array(z.object({ title: z.string(), body: z.string() })),
    }),
});

const services = defineCollection({
  loader: yamlDir('services'),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    icon: z.enum(ICON_NAMES),
    problem: z.string(),
    approach: z.string(),
    deliverables: z.array(z.string()),
    outcomes: z.array(z.string()),
    faqs: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
    order: z.number().int().default(100),
  }),
});

const testimonials = defineCollection({
  loader: yamlDir('testimonials'),
  schema: z.object({
    name: z.string(),
    quote: z.string(),
    role: z.string(),
    company: z.string(),
    consent: z.boolean().default(false),
  }),
});

const caseStudies = defineCollection({
  loader: yamlDir('case-studies'),
  schema: z.object({
    title: z.string(),
    client: z.string(),
    sector: z.string(),
    summary: z.string(),
    challenge: z.string(),
    solution: z.string(),
    results: z.array(z.object({ metric: z.string(), label: z.string() })),
    testimonial: reference('testimonials').nullish(),
    services: z.array(reference('services')).default([]),
    date: z.coerce.date(),
  }),
});

const posts = defineCollection({
  loader: glob({ pattern: '*.mdoc', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      excerpt: z.string(),
      cover: image().nullish(),
      coverAlt: z.string().default(''),
      author: z.string(),
      date: z.coerce.date(),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
    }),
});

const faqs = defineCollection({
  loader: yamlDir('faqs'),
  schema: z.object({
    question: z.string(),
    answer: z.string(),
    category: z.enum(['General', 'Services', 'AI and data', 'Commercial']),
    order: z.number().int().default(100),
  }),
});

/** Fixed-scope, fixed-price packages built around a buying trigger. Each belongs to one service. */
const offers = defineCollection({
  loader: yamlDir('offers'),
  schema: z.object({
    title: z.string(),
    trigger: z.string(),
    summary: z.string(),
    includes: z.array(z.string()),
    duration: z.string(),
    price: z.string(),
    service: reference('services'),
    assumptions: z.array(z.string()).default([]),
    exclusions: z.array(z.string()).default([]),
    order: z.number().int().default(100),
  }),
});

/**
 * The core engagement ladder: discovery call, health check, pilot, retainer, day rate. Scope boundaries are
 * explicit so fixed prices stay profitable and buyers know exactly what they are getting.
 */
const engagements = defineCollection({
  loader: yamlDir('engagements'),
  schema: z.object({
    title: z.string(),
    stage: z.string(),
    price: z.string(),
    duration: z.string(),
    effort: z.string().nullish().default(''),
    summary: z.string(),
    deliverables: z.array(z.string()).default([]),
    assumptions: z.array(z.string()).default([]),
    exclusions: z.array(z.string()).default([]),
    nextStep: z.string().nullish().default(''),
    highlight: z.boolean().default(false),
    order: z.number().int().default(100),
  }),
});

/** How QUALITEE uses AI in practice, what it covers across the lifecycle, and what it measures. */
const approach = defineCollection({
  loader: singleton('approach'),
  schema: z.object({
    workflows: z.array(
      z.object({ title: z.string(), ai: z.string(), engineer: z.string(), control: z.string() }),
    ),
    lifecycle: z.array(z.object({ title: z.string(), body: z.string(), icon: z.enum(ICON_NAMES) })),
    measures: z.array(z.object({ title: z.string(), body: z.string() })),
  }),
});

const pricing = defineCollection({
  loader: singleton('pricing'),
  schema: z.object({
    intro: z.string(),
    terms: z.array(z.string()),
  }),
});

export const collections = {
  settings,
  home,
  about,
  services,
  offers,
  engagements,
  approach,
  pricing,
  testimonials,
  caseStudies,
  posts,
  faqs,
};
