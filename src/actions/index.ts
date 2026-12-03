import { ActionError, defineAction } from 'astro:actions';
import {
  CONTACT_FROM_EMAIL,
  CONTACT_TO_EMAIL,
  KV_REST_API_TOKEN,
  KV_REST_API_URL,
  RESEND_API_KEY,
  TURNSTILE_SECRET_KEY,
  UPSTASH_REDIS_REST_TOKEN,
  UPSTASH_REDIS_REST_URL,
} from 'astro:env/server';
import { Resend } from 'resend';
import { contactSchema, NOT_SURE } from '../lib/contact-schema';
import { createRateLimiter } from '../lib/rate-limit';
import { autoReplyEmail, enquiryEmail } from '../lib/email';
import { verifyTurnstile } from '../lib/turnstile';
import { checkLimits, enquiryRecord, resolveStore, storeEnquiry } from '../lib/enquiry-store';
import { getServices, getSettings } from '../lib/content';
import { SITE } from '../lib/site';

const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

/**
 * What the form shows on success. setupMode: saved, no emails sent, show the setup pop-up.
 * copySent: the visitor was emailed a copy of their message.
 * saved: false only in setup mode when the enquiry could not be kept (no enquiry store connected yet, or it
 * failed). The form then shows a pop-up pointing to other ways to get in touch, rather than an error.
 */
export interface ContactResult {
  ok: true;
  setupMode: boolean;
  copySent: boolean;
  saved: boolean;
}

export const server = {
  contact: defineAction({
    input: contactSchema,
    handler: async (input, ctx) => {
      // Honeypot filled: pretend it worked so bots learn nothing.
      if (input.website)
        return { ok: true, setupMode: false, copySent: false, saved: true } satisfies ContactResult;

      let ip = 'unknown';
      try {
        ip = ctx.clientAddress;
      } catch {
        /* not available in some environments */
      }
      const rate = limiter(ip);
      if (!rate.ok) {
        throw new ActionError({
          code: 'TOO_MANY_REQUESTS',
          message: `Too many messages from your network. Please try again in ${Math.ceil(rate.retryAfterSeconds / 60)} minutes, or email us directly.`,
        });
      }

      const services = await getServices();
      if (input.service !== NOT_SURE && !services.some((s) => s.data.title === input.service)) {
        throw new ActionError({ code: 'BAD_REQUEST', message: 'Please choose a service from the list.' });
      }

      if (TURNSTILE_SECRET_KEY) {
        const human = await verifyTurnstile(input.turnstileToken, TURNSTILE_SECRET_KEY, ip);
        if (!human) {
          throw new ActionError({
            code: 'FORBIDDEN',
            message: 'We could not verify you are human. Please complete the check and try again.',
          });
        }
      } else if (import.meta.env.PROD) {
        console.warn('[contact] TURNSTILE_SECRET_KEY is not set; spam check skipped.');
      }

      const settings = await getSettings();

      // 1. Save the enquiry first, so it survives whatever happens with email.
      const store = resolveStore({
        UPSTASH_REDIS_REST_URL,
        UPSTASH_REDIS_REST_TOKEN,
        KV_REST_API_URL,
        KV_REST_API_TOKEN,
      });
      if (store) {
        // Durable abuse limits: hold across serverless instances, unlike the in-memory limiter above.
        const limits = await checkLimits(ip, store);
        if (!limits.ok && limits.reason === 'visitor') {
          throw new ActionError({
            code: 'TOO_MANY_REQUESTS',
            message: 'Too many messages from your network. Please try again in 10 minutes.',
          });
        }
        if (!limits.ok) {
          console.error('[contact] Daily enquiry limit reached; possible automated abuse.');
          throw new ActionError({
            code: 'TOO_MANY_REQUESTS',
            message:
              'Sorry, we cannot accept more messages today. Please try again tomorrow or message us on LinkedIn.',
          });
        }
      }
      const stored = store ? await storeEnquiry(enquiryRecord(input), store) : false;
      if (store && !stored) console.error('[contact] Could not save the enquiry to the enquiry store.');

      const enquiry = enquiryEmail(input);
      const emailReady = Boolean(RESEND_API_KEY && CONTACT_TO_EMAIL && CONTACT_FROM_EMAIL);

      // 2. Setup mode (switched on in Site settings, or email not configured yet): save only, send nothing.
      if (settings.setupMode || !emailReady) {
        if (stored)
          return { ok: true, setupMode: true, copySent: false, saved: true } satisfies ContactResult;
        if (import.meta.env.DEV) {
          console.info(
            '[contact] Setup mode, no enquiry store configured; would have saved:',
            enquiry.subject,
          );
          return { ok: true, setupMode: true, copySent: false, saved: true } satisfies ContactResult;
        }
        // Never tell someone their details were saved when they were not: the form says so, kindly, and
        // points them to LinkedIn and email instead.
        console.error(
          store
            ? '[contact] Setup mode and the enquiry could not be saved; check the enquiry store.'
            : '[contact] Setup mode and no enquiry store is connected; the enquiry was not kept.',
        );
        return { ok: true, setupMode: true, copySent: false, saved: false } satisfies ContactResult;
      }

      // 3. Normal mode: email the enquiry to us and a copy to the visitor.
      const reply = autoReplyEmail(input, {
        businessName: settings.businessName,
        responseTime: settings.responseTime,
        siteUrl: SITE.url,
      });
      const resend = new Resend(RESEND_API_KEY);
      const from = `${settings.businessName} <${CONTACT_FROM_EMAIL}>`;
      const sent = await resend.emails.send({
        from,
        to: CONTACT_TO_EMAIL!,
        replyTo: input.email,
        subject: enquiry.subject,
        text: enquiry.text,
        html: enquiry.html,
      });
      if (sent.error) {
        console.error('[contact] Resend error:', sent.error.name);
        // Saved already, so the visitor's message is not lost; we just could not email it.
        if (stored)
          return { ok: true, setupMode: false, copySent: false, saved: true } satisfies ContactResult;
        throw new ActionError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Sorry, your message could not be sent. Please try again or email us directly.',
        });
      }

      // The enquiry is safely delivered; an auto-reply failure should not fail the request.
      const auto = await resend.emails.send({
        from,
        to: input.email,
        replyTo: CONTACT_TO_EMAIL,
        subject: reply.subject,
        text: reply.text,
        html: reply.html,
      });
      if (auto.error) console.warn('[contact] Auto-reply failed:', auto.error.name);

      return { ok: true, setupMode: false, copySent: !auto.error, saved: true } satisfies ContactResult;
    },
  }),
};
