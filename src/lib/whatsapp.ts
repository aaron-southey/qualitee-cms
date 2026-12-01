/** E.164: leading +, country code 1-9, up to 15 digits total. */
export const E164_REGEX = /^\+[1-9]\d{6,14}$/;

export function isE164(value: string): boolean {
  return E164_REGEX.test(value);
}

/** Builds a wa.me deep link. wa.me expects the number without "+" or spaces. */
export function whatsappUrl(number: string, prefill?: string): string {
  if (!isE164(number)) throw new Error(`Invalid E.164 number: ${number}`);
  const digits = number.slice(1);
  const text = prefill?.trim();
  return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
}
