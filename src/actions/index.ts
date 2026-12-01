import { ActionError, defineAction } from 'astro:actions';
import {
  CONTACT_FROM_EMAIL,
  CONTACT_TO_EMAIL,
  RESEND_API_KEY,
  TURNSTILE_SECRET_KEY,
} from 'astro:env/server';
import { Resend } from 'resend';
import { contactSchema, NOT_SURE } from '../lib/contact-schema';
import { createRateLimiter } from '../lib/rate-limit';
import { autoReplyEmail, enquiryEmail } from '../lib/email';
import { verifyTurnstile } from '../lib/turnstile';
import { getServices, getSettings } from '../lib/content';
import { SITE } from '../lib/site';

const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

export const server = {
  contact: defineAction({
    input: contactSchema,
    handler: async (input, ctx) => {
      // Honeypot filled: pretend it worked so bots learn nothing.
      if (input.website) return { ok: true };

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
      const enquiry = enquiryEmail(input);
      const reply = autoReplyEmail(input, {
        businessName: settings.businessName,
        responseTime: settings.responseTime,
        siteUrl: SITE.url,
      });

      if (!RESEND_API_KEY || !CONTACT_TO_EMAIL || !CONTACT_FROM_EMAIL) {
        if (import.meta.env.DEV) {
          console.info('[contact] Email not configured; would have sent:', enquiry.subject);
          return { ok: true };
        }
        console.error('[contact] Missing RESEND_API_KEY, CONTACT_TO_EMAIL or CONTACT_FROM_EMAIL.');
        throw new ActionError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Our form is temporarily unavailable. Please email us instead.',
        });
      }

      const resend = new Resend(RESEND_API_KEY);
      const from = `${settings.businessName} <${CONTACT_FROM_EMAIL}>`;
      const sent = await resend.emails.send({
        from,
        to: CONTACT_TO_EMAIL,
        replyTo: input.email,
        subject: enquiry.subject,
        text: enquiry.text,
        html: enquiry.html,
      });
      if (sent.error) {
        console.error('[contact] Resend error:', sent.error.name);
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

      return { ok: true };
    },
  }),
};
