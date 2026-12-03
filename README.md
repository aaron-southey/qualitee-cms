# QUALITEE website and CMS

Marketing site for QUALITEE, a UK AI-enabled software testing consultancy. **AI speed. Quality to a tee.**

Built with Astro 7, TypeScript (strict), Tailwind CSS v4 and Keystatic, deployed to Vercel. Pages are prerendered;
only the Keystatic admin and the contact form action run on the server.

| Area      | Choice                                                                       |
| --------- | ---------------------------------------------------------------------------- |
| Framework | Astro 7 + React islands (contact form only)                                  |
| CMS       | Keystatic: local files in dev, GitHub in production; admin at `/keystatic`   |
| Styling   | Tailwind v4, design tokens as CSS variables in `src/styles/global.css`       |
| Forms     | Astro Actions + Zod (one schema for client and server), Resend, Turnstile    |
| Analytics | Vercel Web Analytics + Speed Insights (cookieless, no consent banner)        |
| Quality   | Vitest, Playwright, axe-core, Lighthouse CI, ESLint, Prettier, `astro check` |

## Local setup

Requires **Node.js 24** (the version CI and Vercel use; `package.json` pins `24.x` so Vercel never jumps to a new major on its own).

```sh
npm install
cp .env.example .env   # optional: everything works without keys locally
npm run dev            # http://localhost:4321, admin at http://localhost:4321/keystatic
```

Without `RESEND_API_KEY` or an enquiry store, the contact form runs in setup mode and logs the enquiry to the terminal. Without Turnstile keys
the spam check is skipped.

| Script             | What it does                                                      |
| ------------------ | ----------------------------------------------------------------- |
| `npm run dev`      | Dev server                                                        |
| `npm run build`    | Production build into `.vercel/output`                            |
| `npm run check`    | `astro check` (types, Astro diagnostics)                          |
| `npm run lint`     | ESLint + Prettier check (`npm run format` to fix)                 |
| `npm test`         | Vitest unit tests                                                 |
| `npm run test:e2e` | Playwright e2e + axe (run `npx playwright install chromium` once) |
| `npx lhci autorun` | Lighthouse CI against the build (asserts 95+)                     |
| `npm run ci`       | check, lint, unit tests and build in one go                       |

Astro 7 runs one dev server per project. Either stop `npm run dev` before `npm run test:e2e`, or test against the
server you already have running with `$env:E2E_BASE_URL="http://localhost:4321"; npm run test:e2e` (PowerShell).

## Project structure

```
keystatic.config.ts        CMS schema (what editors see)
src/content.config.ts      Astro content collections (mirrors the Keystatic schema, with Zod validation)
src/content/               All editable content: singletons/*.yaml, services, case-studies, posts (.mdoc), testimonials, faqs
src/assets/images/         Images managed by Keystatic, optimised to AVIF/WebP at build time
src/actions/index.ts       Contact form server action
src/lib/                   Pure helpers: contact schema, WhatsApp links, rate limiter, SEO, JSON-LD, email, OG images
src/components/            layout/, ui/, cards/, sections/, contact/
src/pages/                 Routes, including og/[...slug].png.ts (generated social images), rss.xml, robots.txt
tests/unit, tests/e2e      Vitest and Playwright suites
vercel.json                Security headers
```

## Editing content

- **Locally:** run `npm run dev`, open `/keystatic`, edit and save. Keystatic writes straight to `src/content/`; commit
  and push the changes.
- **In production:** open `https://<your-domain>/keystatic` and sign in with GitHub. Each save is a commit to the
  repository, which triggers a Vercel redeploy (about a minute).
- **Placeholders:** every seeded placeholder is marked `TODO:`. Find them all with `git grep -n "TODO"`.
- **Proof appears automatically.** The home "What clients say" section appears once a testimonial has "Client has
  consented to publication" ticked (or a client logo is added). Case studies stay out of the navigation and sitemap,
  and their index page is `noindex`, until the first case study is added. The founding-client offer on the home page
  hides when its title is blank.
- **Site settings** (email, optional phone, WhatsApp number in E.164 format such as `+447700900000`, office hours,
  LinkedIn, optional Cal.com link) drive the footer, contact page, WhatsApp button, legal pages and structured data.
- **Business identity:** before incorporation, leave the company fields blank. The footer shows just "© QUALITEE";
  the privacy policy still names the owner as data controller, because UK GDPR requires it. Once incorporated, fill
  in the registered company name, company number and registered office, and the footer, terms and privacy policy
  switch to the company automatically.
- **Hiring:** the About page has a "Join the team" section (linked from the footer) that opens an email to the
  contact address.
- **Pricing and scope** are all editable in Keystatic: **Engagements and pricing** (discovery call, health
  check, pilot, retainer, day rate, each with deliverables, assumptions and exclusions), **Fixed-price offers**
  (packaged specialist engagements, also with assumptions and exclusions) and the **Pricing page** singleton
  (intro and commercial terms). The `/pricing` page, the customer-journey steps and How we work all read from
  these, so a price is only ever edited in one place. Customer-journey steps (Home page → Customer journey
  steps) can link to an engagement to show its price.
- **AI approach** (Keystatic → AI approach) holds the AI-assisted workflows, the testing-lifecycle coverage and
  the outcome measures shown on Home, How we work and Pricing. Describe measures there; put real, client-approved
  results in case studies only.
- The commercial reasoning behind the current positioning, packages and prices is in
  `docs/commercial-review.md`.

## Keystatic GitHub App setup

Production uses GitHub storage, so editors need a GitHub App.

1. Set the repository in `keystatic.config.ts` (`GITHUB_REPO = 'owner/repo'`) and push to GitHub.
2. **Create the app (easiest):** temporarily change the storage line in `keystatic.config.ts` to always use
   `{ kind: 'github', repo: GITHUB_REPO }`, run `npm run dev`, open `http://127.0.0.1:4321/keystatic` and follow
   "Create GitHub App". Keystatic writes `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`,
   `KEYSTATIC_SECRET` and `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` to `.env`. Revert the config change afterwards.
3. **Or create it manually** at GitHub → Settings → Developer settings → GitHub Apps:
   - Callback URLs: `https://<your-domain>/api/keystatic/github/oauth/callback` and
     `http://127.0.0.1:4321/api/keystatic/github/oauth/callback`
   - Tick "Request user authorization (OAuth) during installation"
   - Repository permissions: Contents (read and write), Metadata (read), Pull requests (read and write)
   - Generate a client secret. `KEYSTATIC_SECRET` is any random 32+ character string (`openssl rand -hex 32`).
4. Install the app on the repository (GitHub → the app → Install App).
5. Add the four `KEYSTATIC_*` variables to Vercel (Production environment) and redeploy.
6. In the app's settings, add your custom domain's callback URL once the domain is live.

## Resend (email) setup

1. Create an account at resend.com and add your domain (a subdomain such as `mail.qualitee.co` keeps sending
   reputation separate from your main mailbox).
2. Add the DNS records Resend shows you at your DNS provider:
   - **SPF:** a `TXT` record (on the `send` subdomain) containing `v=spf1 include:amazonses.com ~all`
   - **DKIM:** the `TXT` record at `resend._domainkey`
   - **MX** for bounce handling on the `send` subdomain
   - Recommended **DMARC:** `TXT` at `_dmarc` with `v=DMARC1; p=none; rua=mailto:<you>` (tighten to `quarantine`
     after a few weeks of clean reports)
3. Wait for Resend to show the domain as **Verified**.
4. Create an API key with "Sending access" only, and set `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (an address on the
   verified domain) and `CONTACT_TO_EMAIL` (your inbox) in Vercel.

Each enquiry sends two emails: one to you with **reply-to set to the sender**, and a branded auto-reply to the sender.
If the auto-reply fails, the enquiry still counts as delivered.

## Contact enquiries: storage and setup mode

Every contact-form enquiry is saved to an Upstash Redis database before anything else happens, so none are lost
while email is being set up, or if an email ever fails. Each one is kept for 12 months, in line with the
privacy policy, and then deleted automatically.

**Setup mode** (Keystatic → Site settings → Setup mode) is for before email works. While it is on, or
while the Resend variables are missing, the form saves the enquiry, sends no emails and shows the visitor a
thank-you pop-up with the **Setup mode message**. If an enquiry cannot be saved (for example before
the store is connected), the visitor sees a thank-you pop-up that says honestly their message was not sent and
points them to LinkedIn and email, with their message kept in the form to copy across. It never claims to have
saved something it did not. Switch setup mode off once Resend is configured: enquiries are then emailed to you
and still saved as a backup.

**Set up storage (about five minutes):**

1. Vercel → your project → **Storage** → **Create** → **Upstash for Redis** (Marketplace). Choose the free plan
   and an **EU region** (for example Ireland or Frankfurt; the privacy policy says EU).
2. Connect it to the project for **Production** (and Preview if you want). Vercel adds `KV_REST_API_URL` and
   `KV_REST_API_TOKEN` automatically.
3. Redeploy, submit a test enquiry on the live site, and check it appears.

**Security:**

- Enquiries are personal data. Anyone with the database token can read them all, so treat `KV_REST_API_TOKEN`
  like a password: never paste it into chat, tickets or the repository, and rotate it in Upstash (Settings →
  Reset password) if it may have leaked. The website only uses it on the server.
- Connect the database to **Production only**. If you want enquiries from Vercel preview deployments, give them
  a separate database, so test data never mixes with real enquiries.
- Abuse limits live in the database: 5 submissions per visitor per 10 minutes (by a keyed one-way hash of the
  IP address, never the raw address) and 50 enquiries a day site-wide. A logged "Daily enquiry limit reached"
  error means someone is probably scripting the form.
- Set up **Cloudflare Turnstile** (below) before launch. Without it, only the honeypot and these limits stand
  between a bot and the form.
- Stay on Upstash's free plan unless you need more: if an attack ever reaches its limits, requests stop rather
  than running up a bill.
- Exported CSVs neutralise spreadsheet formulas, but still contain personal data: delete them when done.

**Read enquiries:**

- In the browser: Upstash console → your database → **Data Browser**, search `enquiry:*`. Keys are dated, so
  they sort oldest first.
- As a spreadsheet: copy `KV_REST_API_URL` and `KV_REST_API_TOKEN` into `.env` (Vercel → Storage → the database
  → `.env.local` tab), then run `npm run enquiries > enquiries.csv`. The file holds personal data; it is
  git-ignored, so keep it that way and delete it when done.

## Cloudflare Turnstile setup

1. Cloudflare dashboard → Turnstile → Add widget. Add your production domain (and any Vercel preview domain you test
   on). Widget mode: **Managed**.
2. Set `PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in Vercel.
3. For local testing use Cloudflare's always-pass keys: site `1x00000000000000000000AA`, secret
   `1x0000000000000000000000000000000AA`.

The form also has a hidden honeypot field and a per-IP rate limit (5 submissions per 10 minutes). The limiter is in
memory, so it resets when a serverless instance is recycled; it is a speed bump, not a guarantee.

## Deploying to Vercel

1. Push to GitHub, then in Vercel: **Add New → Project → Import** the repository. The Astro preset is detected
   automatically.
2. Project Settings → General → **Node.js version: 24.x**.
3. Add all environment variables from `.env.example` (Production, and Preview if you want previews to send email).
4. Deploy.
5. Project → **Analytics** and **Speed Insights** → Enable.
6. **Custom domain:** Project Settings → Domains → add `qualitee.co` and `www.qualitee.co`. At your DNS provider
   add the records Vercel shows (typically an `A` record for the apex and a `CNAME` for `www` to Vercel's DNS
   target). Set `www.qualitee.co` to **redirect (308) to `qualitee.co`**, which is the canonical domain.
7. The production URL is set in `astro.config.mjs` (`SITE_URL`) and `src/lib/site.ts` (`SITE.url`) as
   `https://qualitee.co`. If it ever changes, update both so canonicals, sitemap, RSS and OG tags stay correct.

## Security notes

- Headers (CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-Frame-Options, COOP) are set in
  `vercel.json`. They are applied by Vercel at the edge, so check them on the live site (see checklist).
- The CSP allows `'unsafe-inline'` for scripts and styles. Astro's built-in hashed CSP would break the Keystatic admin,
  which injects styles at runtime. The public site renders no user-generated content, which keeps the XSS risk low.
- Secrets are declared with `astro:env` as server-only; only `PUBLIC_*` values can reach the browser.
- `npm audit` currently reports advisories in build-time dependencies (`@astrojs/vercel` → `path-to-regexp`,
  `@tailwindcss/typography` → `postcss-selector-parser`). They do not run in the deployed site; update when upstream
  fixes land.

## Launch checklist

- [ ] Replace every `TODO:` (`git grep -n "TODO"`): WhatsApp number, founder photo, concrete examples in the founder
      story, certifications, prices and AI tools
- [ ] Testimonials, client logos and case studies: only add them with the client's written permission
- [ ] Privacy policy, terms and AI use statement reviewed by a qualified adviser
- [ ] Production domain set in `astro.config.mjs` and `src/lib/site.ts`; `GITHUB_REPO` set in `keystatic.config.ts`
- [ ] Upstash for Redis connected in an EU region; a test enquiry appears in the Data Browser
- [ ] Resend domain verified (SPF, DKIM, DMARC) and all env vars set in Vercel; then switch off setup mode
- [ ] Turnstile widget created for the production domain; keys set in Vercel
- [ ] Keystatic GitHub App installed; sign in at `/keystatic` on the live site and save a test edit
- [ ] Send a real enquiry: you receive it, reply-to is the sender, the auto-reply arrives and is not in spam
- [ ] Tap the WhatsApp button on a phone and check the number and prefilled message
- [ ] `curl -I https://<your-domain>` shows the security headers; check securityheaders.com
- [ ] Vercel Analytics and Speed Insights enabled and receiving data
- [ ] Submit `https://<your-domain>/sitemap-index.xml` in Google Search Console and Bing Webmaster Tools
- [ ] Share a page on LinkedIn (Post Inspector) to check the OG image
- [ ] Run Lighthouse on the live site and keep 95+ in every category
- [ ] Enable branch protection on `main` requiring the CI checks to pass
- [ ] Pay the ICO data protection fee (sole traders handling enquiry data usually need to) and add the number in
      Site settings
