import { NextResponse, type NextRequest } from "next/server";
import { getAskRateLimit } from "@/env";
import { toNdjsonStream } from "@/lib/ndjson";
import { createRateLimiter, retryAfterSeconds } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/safe-redirect";
import { askRequestSchema } from "@/schemas/answer";
import { requireApiRole, type ApiAuthError } from "@/server/auth";
import { streamAnswer } from "@/server/services/ask";

const STATUS: Record<ApiAuthError, number> = { unauthenticated: 401, forbidden: 403 };

// Each question can cost real money once the agent runs, so one person gets a steady pace, not a burst.
// Made on the first question, so the limit is read from the environment at run time, not during the build.
let allowAsk: ReturnType<typeof createRateLimiter> | undefined;

/** Streams one answer as NDJSON events (see askEventSchema). */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers.get("origin"), request.headers.get("host"))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const auth = await requireApiRole("viewer");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: STATUS[auth.error] });

  const body = askRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  allowAsk ??= createRateLimiter({ limit: getAskRateLimit(), windowMs: 60_000 });
  const limit = allowAsk(auth.value.id);
  if (!limit.allowed) {
    // The client counts down from this, so "try again in 12 s" is true.
    const seconds = retryAfterSeconds(limit.retryAfterMs);
    return NextResponse.json({ error: "rate_limited", retry_after_s: seconds }, { status: 429, headers: { "retry-after": String(seconds) } });
  }

  const events = streamAnswer(body.data.question, auth.value, {
    signal: request.signal,
    history: body.data.history,
    previewOnly: body.data.tour === true,
    // Tour runs are demos, so they aren't kept as chats.
    ...(body.data.tour !== true && { chat: { id: body.data.chat_id } }),
  });
  return new Response(toNdjsonStream(events), {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
