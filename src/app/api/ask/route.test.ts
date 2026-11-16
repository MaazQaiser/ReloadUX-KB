import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ASK_RATE_LIMIT } from "@/lib/constants";

// The e2e server raises the limit (its specs share test users), so this is where the real one is proven.
const signedIn = vi.hoisted(() => ({ id: "sara" }));
vi.mock("@/server/auth", () => ({ requireApiRole: async () => ({ ok: true, value: { id: signedIn.id } }) }));
// Only whether a question is let through is under test, not the answer.
vi.mock("@/server/services/ask", () => ({ streamAnswer: async function* () {} }));

/** A fresh copy of the route, so each test starts with an empty limiter and reads the environment again. */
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

async function statusesOf(post: (request: NextRequest) => Promise<Response>, count: number): Promise<number[]> {
  const statuses: number[] = [];
  for (let i = 0; i < count; i++) statuses.push((await post(question())).status);
  return statuses;
}

afterEach(() => {
  vi.unstubAllEnvs();
  signedIn.id = "sara";
});

describe("POST /api/ask", () => {
  it("lets one person ask the default number of questions a minute, then says when to try again", async () => {
    vi.stubEnv("ASK_RATE_LIMIT_PER_MINUTE", "");
    const { POST } = await loadRoute();

    expect(await statusesOf(POST, ASK_RATE_LIMIT.perMinute)).toEqual(Array(ASK_RATE_LIMIT.perMinute).fill(200));
    const refused = await POST(question());
    expect(refused.status).toBe(429);
    const retryAfter = Number(refused.headers.get("retry-after"));
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(60);
    expect(await refused.json()).toEqual({ error: "rate_limited", retry_after_s: retryAfter });

    // The limit is per person: someone else still gets an answer.
    signedIn.id = "ali";
    expect((await POST(question())).status).toBe(200);
  });

  it("uses a raised limit from ASK_RATE_LIMIT_PER_MINUTE", async () => {
    vi.stubEnv("ASK_RATE_LIMIT_PER_MINUTE", "20");
    const { POST } = await loadRoute();

    expect(await statusesOf(POST, 21)).toEqual([...Array<number>(20).fill(200), 429]);
  });
});
