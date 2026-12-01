import { describe, expect, it } from 'vitest';
import { contactSchema, validateContact } from '../../src/lib/contact-schema';

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  company: 'Analytical Engines Ltd',
  phone: '',
  service: 'Test automation (UI, API, mobile)',
  timeline: '',
  message: 'We would like help automating our regression tests.',
  consent: true,
  website: '',
  turnstileToken: '',
};

describe('contactSchema', () => {
  it('accepts a valid enquiry and trims whitespace', () => {
    const out = contactSchema.parse({ ...valid, name: '  Ada Lovelace  ', email: ' ada@example.com ' });
    expect(out.name).toBe('Ada Lovelace');
    expect(out.email).toBe('ada@example.com');
  });

  it('applies defaults for optional fields', () => {
    const { phone: _p, timeline: _t, website: _w, turnstileToken: _k, ...minimal } = valid;
    const out = contactSchema.parse(minimal);
    expect(out).toMatchObject({ phone: '', timeline: '', website: '', turnstileToken: '' });
  });

  it.each([
    ['name', '', 'Please enter your name'],
    ['email', 'not-an-email', 'Please enter a valid email address'],
    ['email', '', 'Please enter your email address'],
    ['company', '', 'Please enter your company name'],
    ['service', '', 'Please choose a service'],
    ['message', 'Too short', 'Please tell us a little more (at least 20 characters)'],
    ['phone', 'call me maybe', 'Please enter a valid phone number'],
    ['consent', false, 'Please agree to the privacy policy so we can reply'],
  ])('rejects invalid %s', (field, value, message) => {
    const errors = validateContact({ ...valid, [field]: value });
    expect(errors?.[field as keyof typeof errors]).toBe(message);
  });

  it('accepts UK phone formats', () => {
    for (const phone of ['+44 20 7946 0000', '020 7946 0000', '(020) 7946-0000']) {
      expect(validateContact({ ...valid, phone })).toBeNull();
    }
  });

  it('rejects unknown timelines and oversized messages', () => {
    expect(validateContact({ ...valid, timeline: 'Yesterday' })?.timeline).toBeDefined();
    expect(validateContact({ ...valid, message: 'x'.repeat(5001) })?.message).toMatch(/too long/);
  });

  it('returns null for a valid payload', () => {
    expect(validateContact(valid)).toBeNull();
  });
});
