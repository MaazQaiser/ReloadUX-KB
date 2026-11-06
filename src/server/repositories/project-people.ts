import "server-only";
import { eq, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { projectDesigners, projectTeam } from "@/server/db/schema";
import type { TeamMember } from "@/schemas/project";

/**
 * The join tables behind a project's people: other designers and the team.
 * Both are written as a whole on every save, inside the save's transaction,
 * so the stored order is always the form's order.
 */

// Written out in full: Drizzle drops table names from columns in a single-table select, which would make these ambiguous.
export const designerIdsColumn = sql<string[]>`coalesce((select array_agg(pd.person_id order by pd.position) from project_designers pd where pd.project_id = "projects"."id"), '{}')`;
export const teamColumn = sql<TeamMember[]>`coalesce((select json_agg(json_build_object('person', pt.person_id, 'role', pt.role) order by pt.position) from project_team pt where pt.project_id = "projects"."id"), '[]'::json)`;

export async function replaceDesigners(tx: Database, projectId: string, designers: readonly string[]): Promise<void> {
  await tx.delete(projectDesigners).where(eq(projectDesigners.project_id, projectId));
  if (designers.length > 0) {
    await tx.insert(projectDesigners).values(designers.map((personId, position) => ({ project_id: projectId, person_id: personId, position })));
  }
}

export async function replaceTeam(tx: Database, projectId: string, team: readonly TeamMember[]): Promise<void> {
  await tx.delete(projectTeam).where(eq(projectTeam.project_id, projectId));
  if (team.length > 0) {
    await tx
      .insert(projectTeam)
      .values(team.map((member, position) => ({ project_id: projectId, person_id: member.person, role: member.role, position })));
  }
}

/** Rewrites both join tables for one save. */
export async function replacePeople(
  tx: Database,
  projectId: string,
  { designers, team }: { designers: readonly string[]; team: readonly TeamMember[] },
): Promise<void> {
  await replaceDesigners(tx, projectId, designers);
  await replaceTeam(tx, projectId, team);
}
