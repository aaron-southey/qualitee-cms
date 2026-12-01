import { describe, expect, it } from 'vitest';
import { autoReplyEmail, enquiryEmail, escapeHtml, oneLine } from '../../src/lib/email';
import { contactSchema } from '../../src/lib/contact-schema';

const data = contactSchema.parse({
  name: 'Eve <script>',
  email: 'eve@example.com',
  company: 'Evil\r\nBcc: victim@example.com',
  service: 'Team training',
  message: 'Line one\nLine two <b>bold</b> & more text here',
  consent: true,
});

describe('email templates', () => {
  it('escapes HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  });

  it('prevents header injection in the subject', () => {
    const { subject } = enquiryEmail(data);
    expect(subject).not.toMatch(/[\r\n]/);
    expect(oneLine('a\r\nb')).toBe('a b');
  });

  it('escapes user content in HTML bodies', () => {
    const { html } = enquiryEmail(data);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;b&gt;bold&lt;/b&gt;');
    expect(html).toContain('Line one<br>Line two');
  });

  it('personalises the auto-reply', () => {
    const r = autoReplyEmail(data, {
      businessName: 'Qualitee',
      responseTime: 'We reply within 1 working day',
      siteUrl: 'https://example.co.uk',
    });
    expect(r.subject).toBe('Thanks for getting in touch with Qualitee');
    expect(r.html).toContain('Hi Eve,');
    expect(r.text).toContain('We reply within 1 working day.');
  });
});
