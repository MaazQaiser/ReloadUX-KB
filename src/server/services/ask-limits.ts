import "server-only";
import { ASK_DAILY_LIMIT } from "@/lib/constants";
import type { User } from "@/schemas/user";
import { reserveAskSlot } from "@/server/repositories/ask-reservations";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export type AskAllowance = { allowed: true } | { allowed: false; limit: "minute" | "day"; retryAfterMs: number };

/**
 * Lets a question through and counts it, or refuses: at most `perMinute`
 * questions in any minute and ASK_DAILY_LIMIT in any 24 hours (CLAUDE.md:
 * rate limit the agent per user). The slot is taken in Postgres before any
 * work starts, so every server instance agrees and questions sent together,
 * stopped or failed still count.
 */
export async function checkAskAllowance(user: Pick<User, "id">, perMinute: number, now = new Date()): Promise<AskAllowance> {
  const slot = await reserveAskSlot(user.id, now, { perMinute, perDay: ASK_DAILY_LIMIT });
  if (slot.reserved) return { allowed: true };
  const ms = slot.window === "day" ? DAY_MS : MINUTE_MS;
  // Room opens again when the oldest question in the window falls out of it.
  const opensAt = (slot.oldest ?? now).getTime() + ms;
  return { allowed: false, limit: slot.window, retryAfterMs: Math.max(1000, opensAt - now.getTime()) };
}
