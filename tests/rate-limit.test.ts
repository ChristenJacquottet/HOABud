import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  checkRateLimit,
  createRateLimiter,
  rateLimitHeaders,
  resetRateLimits
} from "../lib/security/rate-limit.ts";

describe("sliding-window rate limiter", () => {
  test("allows requests up to the limit and blocks excess requests with Retry-After", () => {
    const limiter = createRateLimiter();
    const base = { scope: "chat", key: "org-1:user-1", limit: 3, windowMs: 60_000 };

    const r1 = limiter.check({ ...base, now: 1_000 });
    assert.deepEqual(
      { allowed: r1.allowed, limit: r1.limit, remaining: r1.remaining, retryAfterSeconds: r1.retryAfterSeconds },
      { allowed: true, limit: 3, remaining: 2, retryAfterSeconds: 0 }
    );

    const r2 = limiter.check({ ...base, now: 2_000 });
    assert.equal(r2.allowed, true);
    assert.equal(r2.remaining, 1);

    const r3 = limiter.check({ ...base, now: 3_000 });
    assert.equal(r3.allowed, true);
    assert.equal(r3.remaining, 0);

    const blocked = limiter.check({ ...base, now: 10_000 });
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.remaining, 0);
    // Oldest hit was at 1_000 -> expires at 61_000 -> 51_000ms left -> 51s.
    assert.equal(blocked.retryAfterSeconds, 51);
    assert.equal(blocked.resetAt, 61_000);

    const headers = rateLimitHeaders(blocked);
    assert.equal(headers["Retry-After"], "51");
    assert.equal(headers["X-RateLimit-Limit"], "3");
    assert.equal(headers["X-RateLimit-Remaining"], "0");
  });

  test("slides the window gradually and resets cleanly once timestamps expire", () => {
    const limiter = createRateLimiter();
    const base = { scope: "chat_draft", key: "org-1:user-1", limit: 2, windowMs: 10_000 };

    assert.equal(limiter.check({ ...base, now: 1_000 }).allowed, true);
    assert.equal(limiter.check({ ...base, now: 6_000 }).allowed, true);

    // At 10_999 both hits are still inside the 10s window.
    const blocked = limiter.check({ ...base, now: 10_999 });
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.retryAfterSeconds, 1);

    // At 11_000 the first hit (1_000) expires, freeing 1 slot while 6_000 remains active.
    const partialReset = limiter.check({ ...base, now: 11_000 });
    assert.equal(partialReset.allowed, true);
    assert.equal(partialReset.remaining, 0);

    // Immediately afterward, 6_000 and 11_000 fill the window again.
    assert.equal(limiter.check({ ...base, now: 11_500 }).allowed, false);

    // After a full window passes with no activity, capacity resets completely.
    const fullReset = limiter.check({ ...base, now: 25_000 });
    assert.equal(fullReset.allowed, true);
    assert.equal(fullReset.remaining, 1);
  });

  test("isolates keys across scopes, users, and delimiter-containing identifiers", () => {
    const limiter = createRateLimiter();

    assert.equal(limiter.check({ scope: "chat", key: "org-1:user-1", limit: 1, windowMs: 60_000, now: 1_000 }).allowed, true);
    assert.equal(limiter.check({ scope: "chat", key: "org-1:user-1", limit: 1, windowMs: 60_000, now: 1_000 }).allowed, false);

    // Different user in same scope/org is unaffected.
    assert.equal(limiter.check({ scope: "chat", key: "org-1:user-2", limit: 1, windowMs: 60_000, now: 1_000 }).allowed, true);

    // Same user/org in different scope is unaffected.
    assert.equal(limiter.check({ scope: "documents_upload", key: "org-1:user-1", limit: 1, windowMs: 60_000, now: 1_000 }).allowed, true);

    // Delimiter collisions ("a:b"+"c" vs "a"+"b:c") must stay isolated.
    assert.equal(limiter.check({ scope: "a:b", key: "c", limit: 1, windowMs: 60_000, now: 1_000 }).allowed, true);
    assert.equal(limiter.check({ scope: "a", key: "b:c", limit: 1, windowMs: 60_000, now: 1_000 }).allowed, true);
  });

  test("supports explicit reset on the default limiter and scoped buckets", () => {
    resetRateLimits();
    const opts = { scope: "documents_upload", key: "org-9:user-9", limit: 1, windowMs: 60_000, now: 5_000 };

    assert.equal(checkRateLimit(opts).allowed, true);
    assert.equal(checkRateLimit(opts).allowed, false);

    // Resetting another scope leaves this bucket blocked.
    resetRateLimits("chat");
    assert.equal(checkRateLimit(opts).allowed, false);

    // Resetting this key clears only this key.
    resetRateLimits("documents_upload", "org-9:user-9");
    assert.equal(checkRateLimit(opts).allowed, true);
    resetRateLimits();
  });

  test("fails closed when limit is zero", () => {
    const limiter = createRateLimiter();
    const res = limiter.check({ scope: "chat", key: "user-0", limit: 0, windowMs: 60_000, now: 1_000 });
    assert.equal(res.allowed, false);
    assert.equal(res.remaining, 0);
    assert.equal(res.retryAfterSeconds, 60);
  });
});
