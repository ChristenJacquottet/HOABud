// In-memory sliding-window rate limiter. No server-only import so unit tests
// can exercise it directly under `node --test`.

export type RateLimitOptions = {
  scope: string;
  key: string;
  limit: number;
  windowMs: number;
  now?: number;
};

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: number;
};

type Bucket = {
  timestamps: number[];
  expiresAt: number;
};

const PRUNE_BUCKET_THRESHOLD = 1024;
const MAX_BUCKETS = 10_000;

function compoundKey(scope: string, key: string) {
  return `${scope}\0${key}`;
}

/** Creates an isolated sliding-window rate limiter store. */
export function createRateLimiter() {
  const buckets = new Map<string, Bucket>();

  function pruneExpired(now: number) {
    for (const [entryKey, bucket] of buckets) {
      if (bucket.expiresAt <= now) {
        buckets.delete(entryKey);
      }
    }
    while (buckets.size > MAX_BUCKETS) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey === undefined) break;
      buckets.delete(oldestKey);
    }
  }

  function check({ scope, key, limit, windowMs, now = Date.now() }: RateLimitOptions): RateLimitResult {
    const safeWindowMs = Math.max(1, windowMs);
    const safeLimit = Math.max(0, Math.floor(limit));

    if (buckets.size >= PRUNE_BUCKET_THRESHOLD) {
      pruneExpired(now);
    }

    if (safeLimit === 0) {
      return {
        allowed: false,
        limit: 0,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil(safeWindowMs / 1000)),
        resetAt: now + safeWindowMs
      };
    }

    const storeKey = compoundKey(scope, key);
    const cutoff = now - safeWindowMs;
    const existing = buckets.get(storeKey);
    const active = existing ? existing.timestamps.filter((ts) => ts > cutoff) : [];

    // Re-insert so the Map maintains rough LRU order if MAX_BUCKETS eviction runs.
    if (existing) buckets.delete(storeKey);

    if (active.length >= safeLimit) {
      const oldest = active.reduce((min, ts) => (ts < min ? ts : min), active[0]);
      const newest = active.reduce((max, ts) => (ts > max ? ts : max), active[0]);
      const resetAt = oldest + safeWindowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
      buckets.set(storeKey, {
        timestamps: active,
        expiresAt: newest + safeWindowMs
      });
      return {
        allowed: false,
        limit: safeLimit,
        remaining: 0,
        retryAfterSeconds,
        resetAt
      };
    }

    active.push(now);
    const oldest = active.reduce((min, ts) => (ts < min ? ts : min), active[0]);
    const newest = active.reduce((max, ts) => (ts > max ? ts : max), active[0]);
    buckets.set(storeKey, {
      timestamps: active,
      expiresAt: newest + safeWindowMs
    });

    return {
      allowed: true,
      limit: safeLimit,
      remaining: Math.max(0, safeLimit - active.length),
      retryAfterSeconds: 0,
      resetAt: oldest + safeWindowMs
    };
  }

  function peek({ scope, key, limit, windowMs, now = Date.now() }: RateLimitOptions): RateLimitResult {
    const safeWindowMs = Math.max(1, windowMs);
    const safeLimit = Math.max(0, Math.floor(limit));

    if (safeLimit === 0) {
      return {
        allowed: false,
        limit: 0,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil(safeWindowMs / 1000)),
        resetAt: now + safeWindowMs
      };
    }

    const storeKey = compoundKey(scope, key);
    const cutoff = now - safeWindowMs;
    const existing = buckets.get(storeKey);
    const active = existing ? existing.timestamps.filter((ts) => ts > cutoff) : [];

    if (active.length >= safeLimit) {
      const oldest = active.reduce((min, ts) => (ts < min ? ts : min), active[0]);
      const resetAt = oldest + safeWindowMs;
      return {
        allowed: false,
        limit: safeLimit,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
        resetAt
      };
    }

    const resetAt = active.length
      ? active.reduce((min, ts) => (ts < min ? ts : min), active[0]) + safeWindowMs
      : now + safeWindowMs;
    return {
      allowed: true,
      limit: safeLimit,
      remaining: Math.max(0, safeLimit - active.length),
      retryAfterSeconds: 0,
      resetAt
    };
  }

  function reset(scope?: string, key?: string) {
    if (scope === undefined) {
      buckets.clear();
      return;
    }
    if (key !== undefined) {
      buckets.delete(compoundKey(scope, key));
      return;
    }
    const prefix = `${scope}\0`;
    for (const entryKey of buckets.keys()) {
      if (entryKey.startsWith(prefix)) {
        buckets.delete(entryKey);
      }
    }
  }

  return { check, peek, reset };
}

const defaultLimiter = createRateLimiter();

/** Checks and records one request against the default process-wide sliding-window limiter. */
export function checkRateLimit(options: RateLimitOptions): RateLimitResult {
  return defaultLimiter.check(options);
}

/** Checks whether a bucket is currently limited without recording an attempt. */
export function peekRateLimit(options: RateLimitOptions): RateLimitResult {
  return defaultLimiter.peek(options);
}

/** Clears rate-limit buckets (for unit tests). */
export function resetRateLimits(scope?: string, key?: string) {
  defaultLimiter.reset(scope, key);
}

/** Standard HTTP headers returned on rate-limited 429 responses. */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "Retry-After": String(result.retryAfterSeconds),
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000))
  };
}
