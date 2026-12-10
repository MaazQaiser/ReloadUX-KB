import { NextResponse, type NextRequest } from "next/server";
import { MAX_UPLOAD_REQUEST_BYTES } from "@/lib/image-type";
import { createRateLimiter, retryAfterSeconds } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/safe-redirect";
import { slugSchema } from "@/schemas/common";
import { requireApiRole } from "@/server/auth";
import { libraryChanged } from "@/server/cache/invalidate";
import { logger } from "@/server/logger";
import { uploadVisuals } from "@/server/services/visuals";

const MAX_FILES_PER_REQUEST = 10;
// Per editor, per request; the browser sends one screenshot per request. Generous for a close-out batch, stops runaway scripts.
const allow = createRateLimiter({ limit: 200, windowMs: 60 * 60 * 1000 });

/** Uploads screenshots to a project (multipart: `slug`, one or more `files`). */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers.get("origin"), request.headers.get("host"))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const auth = await requireApiRole("editor");
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.error === "unauthenticated" ? 401 : 403 });
  const limit = allow(auth.value.id);
  if (!limit.allowed) {
    const seconds = retryAfterSeconds(limit.retryAfterMs);
    return NextResponse.json({ error: "rate_limited", retry_after_s: seconds }, { status: 429, headers: { "retry-after": String(seconds) } });
  }

  // Refuse an oversized body before reading it, the same limit Vercel applies, so local and production agree.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_REQUEST_BYTES) {
    return NextResponse.json({ error: "too_large" }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const slug = slugSchema.safeParse(form?.get("slug"));
  const files = (form?.getAll("files") ?? []).filter((entry): entry is File => entry instanceof File);
  if (!slug.success || files.length === 0 || files.length > MAX_FILES_PER_REQUEST) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    const result = await uploadVisuals(
      auth.value,
      slug.data,
      await Promise.all(files.map(async (file) => ({ name: file.name.slice(0, 200), bytes: new Uint8Array(await file.arrayBuffer()) }))),
    );
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 404 });
    libraryChanged("visuals");
    return NextResponse.json({ outcomes: result.value });
  } catch (error) {
    logger.error("visual upload failed", { error, userId: auth.value.id, slug: slug.data });
    return NextResponse.json({ error: "upload_failed" }, { status: 500 });
  }
}
