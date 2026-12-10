import { after, NextResponse, type NextRequest } from "next/server";
import { SHEET_SYNC } from "@/lib/constants";
import { toNdjsonStream } from "@/lib/ndjson";
import { createRateLimiter, retryAfterSeconds } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/safe-redirect";
import { requireApiRole, type ApiAuthError } from "@/server/auth";
import { libraryChanged } from "@/server/cache/invalidate";
import { getSheetRunStatus, streamSheetSync } from "@/server/services/sheet-sync";

const STATUS: Record<ApiAuthError, number> = { unauthenticated: 401, forbidden: 403 };

// New drafts cost a Claude call each, so a double click or a stuck button can't start a burst.
const allowImport = createRateLimiter({ limit: SHEET_SYNC.perMinute, windowMs: 60_000 });

// Long enough for a few dozen new drafts on Vercel; locally there is no limit.
export const maxDuration = 800;

/** Runs the sheet import on the saved sheet, streaming progress as NDJSON (see syncEventSchema). */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers.get("origin"), request.headers.get("host"))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const auth = await requireApiRole("admin");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: STATUS[auth.error] });

  const limit = allowImport(auth.value.id);
  if (!limit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "retry-after": String(retryAfterSeconds(limit.retryAfterMs)) } });
  }

  // The import outlives the stream when the browser leaves, so clear the cached library once its writes are done, not when the response ends.
  let writesDone: () => void = () => {};
  const finished = new Promise<void>((resolve) => {
    writesDone = resolve;
  });
  after(async () => {
    await finished;
    libraryChanged("projects", "people");
  });

  return new Response(toNdjsonStream(streamSheetSync(auth.value.id, { onWritesDone: () => writesDone() })), {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}

/** The latest run's status and progress, so a tab can follow an import it didn't start. */
export async function GET() {
  const auth = await requireApiRole("admin");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: STATUS[auth.error] });
  return NextResponse.json(await getSheetRunStatus(), { headers: { "cache-control": "no-store" } });
}
