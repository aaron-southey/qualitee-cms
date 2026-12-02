import type { ContactData } from './contact-schema';

/**
 * Durable storage for contact-form enquiries, so none are lost while email is being set up (and as a backup
 * once it is). Uses Upstash Redis over its REST API: add "Upstash for Redis" from the Vercel Marketplace and
 * Vercel injects the KV_REST_API_* variables, or set UPSTASH_REDIS_REST_* yourself.
 */

/** Matches the privacy policy: enquiries that do not lead to work are deleted within 12 months. */
export const ENQUIRY_TTL_SECONDS = 365 * 24 * 60 * 60;
export const ENQUIRY_KEY_PREFIX = 'enquiry:';

export interface StoreConfig {
  url: string;
  token: string;
}

export interface StoreEnv {
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
  KV_REST_API_URL?: string;
  KV_REST_API_TOKEN?: string;
}

/** The store to use, or null when none is configured. Upstash's own variable names win over Vercel's. */
export function resolveStore(env: StoreEnv): StoreConfig | null {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

export interface EnquiryRecord {
  id: string;
  receivedAt: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  service: string;
  timeline: string;
  message: string;
  consent: true;
}

/** Only what the person typed, plus when. Spam-check tokens, the honeypot and IP addresses are never stored. */
export function enquiryRecord(
  d: ContactData,
  now = new Date(),
  id: string = crypto.randomUUID(),
): EnquiryRecord {
  return {
    id,
    receivedAt: now.toISOString(),
    name: d.name,
    email: d.email,
    company: d.company,
    phone: d.phone ?? '',
    service: d.service,
    timeline: d.timeline ?? '',
    message: d.message,
    consent: true,
  };
}

/** Keys sort by date in the Upstash data browser, e.g. enquiry:2026-12-02T10:15:00.000Z:<id>. */
export const enquiryKey = (r: EnquiryRecord) => `${ENQUIRY_KEY_PREFIX}${r.receivedAt}:${r.id}`;

/** Saves the enquiry. Returns false (never throws) so the caller decides what to tell the visitor. */
export async function storeEnquiry(
  record: EnquiryRecord,
  config: StoreConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const res = await fetchImpl(config.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(['SET', enquiryKey(record), JSON.stringify(record), 'EX', ENQUIRY_TTL_SECONDS]),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return false;
    const body = (await res.json()) as { result?: unknown };
    return body.result === 'OK';
  } catch {
    return false;
  }
}

/**
 * Abuse limits kept in the store itself, so they hold across serverless instances (the in-memory limiter
 * resets whenever Vercel starts a new one). They bound how fast, and how far, a script can fill the database.
 */
export const LIMITS = {
  perVisitor: { max: 5, windowSeconds: 10 * 60 },
  /** Far above any real consultancy's daily enquiries; caps storage and email volume during an attack. */
  perDay: 50,
} as const;

export type LimitResult = { ok: true } | { ok: false; reason: 'visitor' | 'daily' };

/**
 * One-way, keyed hash of the visitor's IP address, so the store never holds a raw address. Keyed with the
 * store token: without it, the hash cannot be reversed by trying every IPv4 address.
 */
export async function visitorHash(ip: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(sig).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Counts this submission against the per-visitor and daily limits in one round trip. If the store cannot be
 * reached it allows the submission: saving will fail too, and the caller already handles that honestly.
 */
export async function checkLimits(
  ip: string,
  config: StoreConfig,
  now = new Date(),
  fetchImpl: typeof fetch = fetch,
): Promise<LimitResult> {
  const visitorKey = `ratelimit:visitor:${await visitorHash(ip, config.token)}`;
  const dayKey = `ratelimit:day:${now.toISOString().slice(0, 10)}`;
  try {
    const res = await fetchImpl(`${config.url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', visitorKey],
        ['EXPIRE', visitorKey, LIMITS.perVisitor.windowSeconds, 'NX'],
        ['INCR', dayKey],
        ['EXPIRE', dayKey, 2 * 24 * 60 * 60, 'NX'],
      ]),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { ok: true };
    const [visitor, , day] = (await res.json()) as { result?: unknown }[];
    if (Number(visitor?.result) > LIMITS.perVisitor.max) return { ok: false, reason: 'visitor' };
    if (Number(day?.result) > LIMITS.perDay) return { ok: false, reason: 'daily' };
    return { ok: true };
  } catch {
    return { ok: true };
  }
}
