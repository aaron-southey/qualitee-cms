import { describe, expect, it, vi } from 'vitest';
import {
  checkLimits,
  ENQUIRY_TTL_SECONDS,
  LIMITS,
  enquiryKey,
  enquiryRecord,
  resolveStore,
  storeEnquiry,
  visitorHash,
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

  it('never stores a raw IP address: visitors are a keyed one-way hash', async () => {
    const a = await visitorHash('203.0.113.7', 'token-a');
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toContain('203');
    expect(await visitorHash('203.0.113.7', 'token-a')).toBe(a);
    expect(await visitorHash('203.0.113.7', 'token-b')).not.toBe(a);
  });

  const pipeline = (visitor: number, day: number) =>
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ result: visitor }, { result: 1 }, { result: day }, { result: 1 }]), {
        status: 200,
      }),
    );

  it('counts each submission per visitor and per day in one pipelined request', async () => {
    const fetchMock = pipeline(1, 1);
    await expect(checkLimits('203.0.113.7', config, now, fetchMock)).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${config.url}/pipeline`);
    const commands = JSON.parse(init.body);
    expect(commands[0][0]).toBe('INCR');
    expect(commands[0][1]).toMatch(/^ratelimit:visitor:[0-9a-f]{32}$/);
    expect(commands[1]).toEqual(['EXPIRE', commands[0][1], LIMITS.perVisitor.windowSeconds, 'NX']);
    expect(commands[2]).toEqual(['INCR', 'ratelimit:day:2026-12-02']);
    expect(init.body).not.toContain('203.0.113.7');
  });

  it('blocks a visitor over the limit, and everyone once the daily cap is reached', async () => {
    const max = LIMITS.perVisitor.max;
    await expect(checkLimits('ip', config, now, pipeline(max, 1))).resolves.toEqual({ ok: true });
    await expect(checkLimits('ip', config, now, pipeline(max + 1, 1))).resolves.toEqual({
      ok: false,
      reason: 'visitor',
    });
    await expect(checkLimits('ip', config, now, pipeline(1, LIMITS.perDay + 1))).resolves.toEqual({
      ok: false,
      reason: 'daily',
    });
  });

  it('allows the submission when the store is unreachable (saving then fails and is reported)', async () => {
    await expect(
      checkLimits('ip', config, now, vi.fn().mockRejectedValue(new Error('offline'))),
    ).resolves.toEqual({ ok: true });
  });
});
