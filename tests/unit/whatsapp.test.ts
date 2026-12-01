import { describe, expect, it } from 'vitest';
import { isE164, whatsappUrl } from '../../src/lib/whatsapp';

describe('whatsapp', () => {
  it('validates E.164 numbers', () => {
    expect(isE164('+447700900000')).toBe(true);
    expect(isE164('447700900000')).toBe(false);
    expect(isE164('+44 7700 900000')).toBe(false);
    expect(isE164('+0123456789')).toBe(false);
  });

  it('builds a wa.me link without the plus and with encoded text', () => {
    expect(whatsappUrl('+447700900000', "Hi, I'd like a chat & a quote?")).toBe(
      "https://wa.me/447700900000?text=Hi%2C%20I'd%20like%20a%20chat%20%26%20a%20quote%3F",
    );
  });

  it('omits text when the prefill is blank', () => {
    expect(whatsappUrl('+447700900000', '  ')).toBe('https://wa.me/447700900000');
  });

  it('throws on an invalid number', () => {
    expect(() => whatsappUrl('07700 900000')).toThrow(/E\.164/);
  });
});
