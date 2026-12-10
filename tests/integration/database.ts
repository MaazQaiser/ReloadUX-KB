import { getTableName, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  askReservations,
  chats,
  conversations,
  googleConnections,
  knowledgeGaps,
  notionConnections,
  notionImportItems,
  people,
  projectChunks,
  projectDesigners,
  projects,
  projectTeam,
  sheetImportRuns,
  sheetMatchDecisions,
  tagValues,
  users,
  verifiedAnswers,
  visuals,
} from "@/server/db/schema";

const TABLES = [
  askReservations,
  sheetImportRuns,
  sheetMatchDecisions,
  notionImportItems,
  notionConnections,
  googleConnections,
  projectChunks,
  projectDesigners,
  projectTeam,
  visuals,
  projects,
  people,
  users,
  conversations,
  chats,
  knowledgeGaps,
  verifiedAnswers,
  tagValues,
];

/** Empties every table, keeping the schema the setup file migrated. */
export async function resetDatabase(): Promise<void> {
  await (await getDb()).execute(sql.raw(`truncate ${TABLES.map((table) => `"${getTableName(table)}"`).join(", ")}`));
}

/** People rows with fixed ids, for tests whose projects point at made-up designers. */
export async function insertPeopleWithIds(ids: readonly string[]): Promise<void> {
  await (await getDb()).insert(people).values(
    ids.map((id, index) => ({ id, name: `Person ${index + 1}`, slug: `person-${index + 1}`, roles: ["designer"], updated_by: "system:test", updated_at: new Date() })),
  );
}
