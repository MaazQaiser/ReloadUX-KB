import "server-only";
import { ASK_DAILY_LIMIT } from "@/lib/constants";
import type { User } from "@/schemas/user";
import { countTurnsSince } from "@/server/repositories/conversations";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export type AskAllowance = { allowed: true } | { allowed: false; limit: "minute" | "day"; retryAfterMs: number };

/**
 * Whether someone may ask now: at most `perMinute` questions in any minute and
 * ASK_DAILY_LIMIT in any 24 hours (CLAUDE.md: rate limit the agent per user).
 * Counted from the turn log in Postgres, so every server instance agrees.
 */
export async function checkAskAllowance(user: Pick<User, "id">, perMinute: number, now = new Date()): Promise<AskAllowance> {
  const window = async (ms: number, limit: number, name: "minute" | "day"): Promise<AskAllowance | null> => {
    const { count, oldest } = await countTurnsSince(user.id, new Date(now.getTime() - ms));
    if (count < limit) return null;
    // Room opens again when the oldest question in the window falls out of it.
    return { allowed: false, limit: name, retryAfterMs: Math.max(1000, (oldest ? oldest.getTime() + ms : now.getTime() + ms) - now.getTime()) };
  };
  return (await window(DAY_MS, ASK_DAILY_LIMIT, "day")) ?? (await window(MINUTE_MS, perMinute, "minute")) ?? { allowed: true };
}
