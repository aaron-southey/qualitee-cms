export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Basic fixed-window, in-memory, per-key limiter. Memory is per serverless instance,
 * so this is a speed bump against abuse rather than a guarantee.
 */
export function createRateLimiter({
  limit,
  windowMs,
  now = () => Date.now(),
  maxKeys = 5000,
}: {
  limit: number;
  windowMs: number;
  now?: () => number;
  maxKeys?: number;
}) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return function check(key: string): RateLimitResult {
    const t = now();
    if (hits.size > maxKeys) {
      for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k);
    }
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= t) {
      entry = { count: 0, resetAt: t + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    const ok = entry.count <= limit;
    return {
      ok,
      remaining: Math.max(0, limit - entry.count),
      retryAfterSeconds: ok ? 0 : Math.ceil((entry.resetAt - t) / 1000),
    };
  };
}
