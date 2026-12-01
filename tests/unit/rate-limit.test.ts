import { describe, expect, it } from 'vitest';
import { createRateLimiter } from '../../src/lib/rate-limit';

describe('createRateLimiter', () => {
  it('allows up to the limit then blocks, per key', () => {
    const t = 0;
    const check = createRateLimiter({ limit: 2, windowMs: 1000, now: () => t });
    expect(check('a').ok).toBe(true);
    expect(check('a')).toMatchObject({ ok: true, remaining: 0 });
    expect(check('a')).toMatchObject({ ok: false, retryAfterSeconds: 1 });
    expect(check('b').ok).toBe(true);
  });

  it('resets after the window', () => {
    let t = 0;
    const check = createRateLimiter({ limit: 1, windowMs: 1000, now: () => t });
    check('a');
    expect(check('a').ok).toBe(false);
    t = 1001;
    expect(check('a').ok).toBe(true);
  });

  it('prunes expired keys when the map grows', () => {
    let t = 0;
    const check = createRateLimiter({ limit: 1, windowMs: 10, now: () => t, maxKeys: 2 });
    ['a', 'b', 'c'].forEach((k) => check(k));
    t = 100;
    expect(check('d').ok).toBe(true);
    expect(check('a').ok).toBe(true);
  });
});
