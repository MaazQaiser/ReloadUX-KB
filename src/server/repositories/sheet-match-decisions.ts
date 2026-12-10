import "server-only";
import { asc, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db/client";
import { sheetMatchDecisions } from "@/server/db/schema";
import { actorSchema } from "@/schemas/common";
import { matchChoiceSchema, type MatchChoice } from "@/schemas/sheet-sync";
import { newId } from "./rows";

const decisionSchema = z.object({ name: z.string().trim().min(1).max(500), choice: matchChoiceSchema });

/** Every saved decision, oldest first. */
export async function listSheetMatchDecisions(): Promise<{ name: string; choice: MatchChoice }[]> {
  const rows = await (await getDb())
    .select({ name: sheetMatchDecisions.sheet_name, choice: sheetMatchDecisions.choice })
    .from(sheetMatchDecisions)
    .orderBy(asc(sheetMatchDecisions.created_at));
  return rows.map((row) => decisionSchema.parse(row));
}

/** Saves decisions by sheet name, replacing earlier ones for the same name, and forgets the names in `clear`. */
export async function saveSheetMatchDecisions(
  decisions: readonly { name: string; choice: MatchChoice }[],
  clear: readonly string[],
  actor: string,
): Promise<void> {
  const by = actorSchema.parse(actor);
  const now = new Date();
  const rows = decisions.map((decision) => decisionSchema.parse(decision));
  const db = await getDb();
  await db.transaction(async (tx) => {
    if (clear.length > 0) await tx.delete(sheetMatchDecisions).where(inArray(sheetMatchDecisions.sheet_name, [...clear]));
    for (const row of rows) {
      await tx
        .insert(sheetMatchDecisions)
        .values({ id: newId(), sheet_name: row.name, choice: row.choice, created_at: now, updated_by: by, updated_at: now })
        .onConflictDoUpdate({ target: sheetMatchDecisions.sheet_name, set: { choice: row.choice, updated_by: by, updated_at: now } });
    }
  });
}
