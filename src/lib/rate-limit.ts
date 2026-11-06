export interface RateLimitResult {
  allowed: boolean;
  /** When refused, how long until the window resets, so the client can say "try again in 12 s". */
  retryAfterMs: number;
}

/**
 * A fixed-window limiter kept in memory. Good enough for one server; on
 * Vercel each instance counts separately, so move this to a shared store
 * (e.g. Postgres or Upstash) before relying on it there.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, { start: number; count: number }>();
  return function allow(key: string, now = Date.now()): RateLimitResult {
    const current = windows.get(key);
    if (!current || now - current.start >= windowMs) {
      windows.set(key, { start: now, count: 1 });
      return { allowed: true, retryAfterMs: 0 };
    }
    if (current.count >= limit) return { allowed: false, retryAfterMs: current.start + windowMs - now };
    current.count += 1;
    return { allowed: true, retryAfterMs: 0 };
  };
}

/** Whole seconds for a Retry-After header: never 0, so "try again" never means "now". */
export function retryAfterSeconds(ms: number): number {
  return Math.max(1, Math.ceil(ms / 1000));
}
