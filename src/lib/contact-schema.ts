import { z } from 'astro/zod';

/** Shared by the browser (ContactForm) and the server (actions/index.ts). Keep it dependency-free. */
export const NOT_SURE = 'Not sure yet';
export const TIMELINES = [
  'As soon as possible',
  'Within a month',
  '1–3 months',
  '3+ months',
  'Just exploring',
] as const;

const optionalText = (max: number) => z.string().trim().max(max).optional().default('');

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100, 'Name is too long'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address')
    .max(254, 'Email is too long')
    .pipe(z.email('Please enter a valid email address')),
  company: z.string().trim().min(1, 'Please enter your company name').max(120, 'Company name is too long'),
  phone: optionalText(30).refine(
    (v) => v === '' || /^\+?[\d\s()-]{7,30}$/.test(v),
    'Please enter a valid phone number',
  ),
  service: z.string().trim().min(1, 'Please choose a service').max(120),
  timeline: z
    .union([z.enum(TIMELINES), z.literal('')])
    .optional()
    .default(''),
  message: z
    .string()
    .trim()
    .min(20, 'Please tell us a little more (at least 20 characters)')
    .max(5000, 'Message is too long (5,000 characters max)'),
  consent: z.boolean().refine((v) => v, 'Please agree to the privacy policy so we can reply'),
  /** Honeypot: real people never see or fill this. */
  website: optionalText(200),
  turnstileToken: optionalText(4096),
});

export type ContactInput = z.input<typeof contactSchema>;
export type ContactData = z.output<typeof contactSchema>;
export type ContactField = keyof ContactInput;

/** Returns the first error message per field, or null when valid. */
export function validateContact(input: unknown): Partial<Record<ContactField, string>> | null {
  const result = contactSchema.safeParse(input);
  if (result.success) return null;
  const errors: Partial<Record<ContactField, string>> = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as ContactField | undefined;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}
