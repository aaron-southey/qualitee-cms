// @ts-check
import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import { readdirSync } from 'node:fs';

// Production domain. Keep in sync with SITE.url in src/lib/site.ts.
const SITE_URL = 'https://qualitee.co';
const hasCaseStudies = readdirSync('./src/content/case-studies').some((f) => f.endsWith('.yaml'));

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
  env: {
    schema: {
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_TO_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_FROM_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),
      // Enquiry storage (Upstash Redis). Vercel's Upstash integration sets the KV_* names automatically.
      UPSTASH_REDIS_REST_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      UPSTASH_REDIS_REST_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
      KV_REST_API_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      KV_REST_API_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  integrations: [
    react(),
    markdoc(),
    keystatic(),
    sitemap({
      // Case study pages are left out of the sitemap until at least one case study exists.
      filter: (page) =>
        !/\/(keystatic|api|og)\b/.test(page) &&
        !page.includes('/404') &&
        (hasCaseStudies || !page.includes('/case-studies')),
      // Match the canonical URLs, which have no trailing slash (except the home page).
      serialize: (item) => ({
        ...item,
        url: item.url.replace(/(?<=[^/])\/$/, '').replace(/^(https:\/\/[^/]+)$/, '$1/'),
      }),
    }),
  ],
  adapter: vercel({ imageService: false }),
  image: { responsiveStyles: true, layout: 'constrained' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
});
