import { describe, expect, it, vi } from 'vitest';
import {
  ENQUIRY_TTL_SECONDS,
  enquiryKey,
  enquiryRecord,
  resolveStore,
  storeEnquiry,
} from '../../src/lib/enquiry-store';
import { contactSchema } from '../../src/lib/contact-schema';

const input = contactSchema.parse({
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  company: 'Analytical Engines Ltd',
  service: 'Not sure yet',
  message: 'We would like help with our regression testing, please.',
  consent: true,
  website: '',
  turnstileToken: 'secret-token',
});
const now = new Date('2026-12-02T10:15:00.000Z');
const record = enquiryRecord(input, now, 'abc');
const config = { url: 'https://eu1-example.upstash.io', token: 't0k3n' };

const okResponse = (result: unknown, status = 200) =>
  new Response(JSON.stringify({ result }), { status, headers: { 'Content-Type': 'application/json' } });

describe('enquiry store', () => {
  it('resolves Upstash or Vercel KV variables, and nothing when incomplete', () => {
    expect(resolveStore({})).toBeNull();
    expect(resolveStore({ KV_REST_API_URL: 'https://x.upstash.io' })).toBeNull();
    expect(resolveStore({ KV_REST_API_URL: 'https://kv.upstash.io/', KV_REST_API_TOKEN: 'kv' })).toEqual({
      url: 'https://kv.upstash.io',
      token: 'kv',
    });
    expect(
      resolveStore({
        UPSTASH_REDIS_REST_URL: 'https://up.upstash.io',
        UPSTASH_REDIS_REST_TOKEN: 'up',
        KV_REST_API_URL: 'https://kv.upstash.io',
        KV_REST_API_TOKEN: 'kv',
      }),
    ).toEqual({ url: 'https://up.upstash.io', token: 'up' });
  });

  it('stores only what the person typed, never spam-check tokens or the honeypot', () => {
    expect(record).toEqual({
      id: 'abc',
      receivedAt: '2026-12-02T10:15:00.000Z',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      company: 'Analytical Engines Ltd',
      phone: '',
      service: 'Not sure yet',
      timeline: '',
      message: 'We would like help with our regression testing, please.',
      consent: true,
    });
    expect(JSON.stringify(record)).not.toContain('secret-token');
  });

  it('uses dated keys so enquiries sort oldest first', () => {
    expect(enquiryKey(record)).toBe('enquiry:2026-12-02T10:15:00.000Z:abc');
  });

  it('saves with a 12-month expiry, authenticated with the token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse('OK'));
    await expect(storeEnquiry(record, config, fetchMock)).resolves.toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(config.url);
    expect(init.headers.Authorization).toBe('Bearer t0k3n');
    const command = JSON.parse(init.body);
    expect(command.slice(0, 2)).toEqual(['SET', 'enquiry:2026-12-02T10:15:00.000Z:abc']);
    expect(JSON.parse(command[2])).toEqual(record);
    expect(command.slice(3)).toEqual(['EX', ENQUIRY_TTL_SECONDS]);
    expect(ENQUIRY_TTL_SECONDS).toBe(365 * 24 * 60 * 60);
  });

  it('reports failure instead of throwing, so the visitor is never told a lost enquiry was saved', async () => {
    await expect(
      storeEnquiry(record, config, vi.fn().mockResolvedValue(okResponse(null, 401))),
    ).resolves.toBe(false);
    await expect(storeEnquiry(record, config, vi.fn().mockResolvedValue(okResponse(null)))).resolves.toBe(
      false,
    );
    await expect(storeEnquiry(record, config, vi.fn().mockRejectedValue(new Error('offline')))).resolves.toBe(
      false,
    );
  });
});
