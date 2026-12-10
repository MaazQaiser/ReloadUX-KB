import { MAX_IMAGE_BYTES, MAX_IMAGE_MB } from "@/lib/image-type";

export interface UploadOutcome {
  name: string;
  ok: boolean;
  reason?: string;
}

/** What one request returned: the file's outcome, or an error code for the whole request. */
export type SendResult = { outcomes: UploadOutcome[] } | { error: string };

// Errors that would fail every remaining file the same way.
const STOP_ON = new Set(["rate_limited", "forbidden", "unauthenticated", "project_not_found"]);

/**
 * Uploads picked files one request each, so no request passes Vercel's body
 * limit. A file over the size limit is turned away here without being sent.
 */
export async function uploadOneByOne<F extends { name: string; size: number }>(
  files: readonly F[],
  send: (file: F) => Promise<SendResult>,
): Promise<{ outcomes: UploadOutcome[]; error?: string }> {
  const outcomes: UploadOutcome[] = [];
  for (const file of files) {
    if (file.size > MAX_IMAGE_BYTES) {
      outcomes.push({ name: file.name, ok: false, reason: `is over ${MAX_IMAGE_MB} MB` });
      continue;
    }
    const result = await send(file);
    if ("error" in result) {
      if (STOP_ON.has(result.error)) return { outcomes, error: result.error };
      outcomes.push({ name: file.name, ok: false, reason: "couldn't be uploaded" });
      continue;
    }
    outcomes.push(...result.outcomes);
  }
  return { outcomes };
}
