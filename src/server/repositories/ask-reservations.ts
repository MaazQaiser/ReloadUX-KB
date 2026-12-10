import "server-only";
import { and, count, eq, gte, lt, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { askReservations } from "@/server/db/schema";
import { newId } from "./rows";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export type AskReservation = { reserved: true } | { reserved: false; window: "minute" | "day"; oldest: Date | null };

/**
 * Takes one of this person's Ask slots, or says which window is full. The
 * count and the insert run under a per-user lock in one transaction, so
 * questions sent together can't all see room, and a slot is spent the moment
 * the question is let through, even if it's stopped or fails later.
 */
export async function reserveAskSlot(userId: string, now: Date, limits: { perMinute: number; perDay: number }): Promise<AskReservation> {
  return (await getDb()).transaction(async (tx) => {
    // Transaction-scoped, so it is released at commit and safe behind Neon's pooler.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`ask:${userId}`}))`);
    await tx.delete(askReservations).where(and(eq(askReservations.user_id, userId), lt(askReservations.at, new Date(now.getTime() - DAY_MS))));

    const usage = async (ms: number) => {
      const [row] = await tx
        .select({ count: count(), oldest: sql<string | null>`min(${askReservations.at})` })
        .from(askReservations)
        .where(and(eq(askReservations.user_id, userId), gte(askReservations.at, new Date(now.getTime() - ms))));
      return { count: row?.count ?? 0, oldest: row?.oldest ? new Date(row.oldest) : null };
    };
    const day = await usage(DAY_MS);
    if (day.count >= limits.perDay) return { reserved: false, window: "day", oldest: day.oldest };
    const minute = await usage(MINUTE_MS);
    if (minute.count >= limits.perMinute) return { reserved: false, window: "minute", oldest: minute.oldest };

    await tx.insert(askReservations).values({ id: newId(), user_id: userId, at: now });
    return { reserved: true };
  });
}
