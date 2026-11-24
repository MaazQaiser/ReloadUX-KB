import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ASK_LIMIT_HEADER, ASK_RATE_LIMIT } from "@/lib/constants";

vi.mock("@/server/auth", () => ({ requireApiRole: async () => ({ ok: true, value: { id: "sara" } }) }));
// Only whether a question is let through is under test, not the answer.
vi.mock("@/server/services/ask", () => ({ streamAnswer: async function* () {} }));
const limits = vi.hoisted(() => ({ checkAskAllowance: vi.fn(async (): Promise<unknown> => ({ allowed: true })) }));
vi.mock("@/server/services/ask-limits", () => limits);

/** A fresh copy of the route, so each test reads the environment again (the limit is cached once read). */
async function loadRoute() {
  vi.resetModules();
  return import("./route");
}

function question(): NextRequest {
  return new NextRequest("http://localhost:3000/api/ask", {
    method: "POST",
    headers: { origin: "http://localhost:3000", host: "localhost:3000", "content-type": "application/json" },
    body: JSON.stringify({ question: "Have we built any education platforms?" }),
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  limits.checkAskAllowance.mockClear();
});

describe("POST /api/ask", () => {
  it("checks the asker against the default per-minute limit and answers when allowed", async () => {
    vi.stubEnv("ASK_RATE_LIMIT_PER_MINUTE", "");
    const { POST } = await loadRoute();
    expect((await POST(question())).status).toBe(200);
    expect(limits.checkAskAllowance).toHaveBeenCalledWith({ id: "sara" }, ASK_RATE_LIMIT.perMinute);
  });

  it("uses a raised limit from ASK_RATE_LIMIT_PER_MINUTE", async () => {
    vi.stubEnv("ASK_RATE_LIMIT_PER_MINUTE", "20");
    const { POST } = await loadRoute();
    await POST(question());
    expect(limits.checkAskAllowance).toHaveBeenCalledWith({ id: "sara" }, 20);
  });

  it("says when to try again, and which limit was hit", async () => {
    limits.checkAskAllowance.mockResolvedValueOnce({ allowed: false, limit: "day", retryAfterMs: 3_000_000 });
    const { POST } = await loadRoute();
    const refused = await POST(question());
    expect(refused.status).toBe(429);
    expect(refused.headers.get("retry-after")).toBe("3000");
    expect(refused.headers.get(ASK_LIMIT_HEADER)).toBe("day");
    expect(await refused.json()).toEqual({ error: "rate_limited", retry_after_s: 3000 });
  });
});
