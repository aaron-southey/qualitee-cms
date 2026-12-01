// @ts-check
import { defineConfig, envField } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import markdoc from '@astrojs/markdoc';
import keystatic from '@keystatic/astro';
import { readdirSync } from 'node:fs';

// TODO: replace with the production domain once it is live.
const SITE_URL = 'https://www.qualitee.co.uk';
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
    }),
  ],
  adapter: vercel({ imageService: false }),
  image: { responsiveStyles: true, layout: 'constrained' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
});
