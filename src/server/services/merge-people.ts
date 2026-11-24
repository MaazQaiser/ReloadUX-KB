import "server-only";
import { err, ok, type Result } from "@/lib/result";
import type { Actor } from "@/schemas/common";
import type { Project } from "@/schemas/project";
import { findPersonBySlug, softDeletePersonById } from "@/server/repositories/people";
import { findProjectBySlug, listAllVisibleProjects, listDraftProjects } from "@/server/repositories/projects";
import { toInput } from "@/server/sheets/enrich";
import { saveProject } from "@/server/services/projects";

export type MergeError = "not_found" | "same_person";

/** A project with one person's place taken by another, each place kept once. */
export function replacePerson(project: Project, from: string, into: string): Project | null {
  const swap = (id: string) => (id === from ? into : id);
  const refers =
    project.lead_designer === from ||
    project.account_manager === from ||
    project.designers.includes(from) ||
    project.team.some((member) => member.person === from);
  if (!refers) return null;
  const lead = swap(project.lead_designer);
  const team = project.team.map((member) => ({ ...member, person: swap(member.person) }));
  return {
    ...project,
    lead_designer: lead,
    account_manager: project.account_manager && swap(project.account_manager),
    designers: [...new Set(project.designers.map(swap))].filter((id) => id !== lead),
    team: team.filter((member, index) => team.findIndex((other) => other.person === member.person && other.role === member.role) === index),
  };
}

/**
 * Folds a duplicate person into the real one: every project that names the
 * duplicate names the real person instead, then the duplicate is soft-deleted.
 */
export async function mergePeople(
  fromSlug: string,
  intoSlug: string,
  { actor, dryRun }: { actor: Actor; dryRun: boolean },
): Promise<Result<{ from: string; into: string; projects: string[] }, MergeError>> {
  const [from, into] = await Promise.all([findPersonBySlug(fromSlug), findPersonBySlug(intoSlug)]);
  if (!from || !into) return err("not_found");
  if (from.id === into.id) return err("same_person");

  const projects = [...(await listAllVisibleProjects()), ...(await listDraftProjects())];
  const touched: string[] = [];
  for (const listed of projects) {
    const project = dryRun ? listed : await findProjectBySlug(listed.slug, { includeDrafts: true });
    const merged = project && replacePerson(project, from.id, into.id);
    if (!project || !merged) continue;
    touched.push(project.slug);
    if (dryRun) continue;
    const saved = await saveProject(toInput(merged), {
      actor,
      reviewStatus: project.review_status,
      source: project.source,
      notionPageId: project.notion_page_id ?? null,
    });
    if (!saved.ok) throw new Error(`couldn't save ${project.slug} while merging people`);
  }
  if (!dryRun) await softDeletePersonById(from.id, actor);
  return ok({ from: from.name, into: into.name, projects: touched });
}
