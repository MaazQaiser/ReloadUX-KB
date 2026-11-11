import { describe, expect, it } from "vitest";
import { createRateLimiter, retryAfterSeconds } from "./rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit per window, per key", () => {
    const allow = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect([allow("a", 0), allow("a", 10), allow("a", 20), allow("b", 20)].map((result) => result.allowed)).toEqual([true, true, false, true]);
    expect(allow("a", 1000).allowed).toBe(true);
  });

  it("says how long until a refused key can try again", () => {
    const allow = createRateLimiter({ limit: 1, windowMs: 60_000 });
    allow("a", 0);
    expect(allow("a", 47_500)).toEqual({ allowed: false, retryAfterMs: 12_500 });
  });
});

describe("retryAfterSeconds", () => {
  it("rounds up to whole seconds and never says 0", () => {
    expect(retryAfterSeconds(12_500)).toBe(13);
    expect(retryAfterSeconds(0)).toBe(1);
  });
});
