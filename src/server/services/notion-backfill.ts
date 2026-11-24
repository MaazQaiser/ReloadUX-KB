import "server-only";
import type { Project } from "@/schemas/project";
import type { Logger } from "@/server/logger";
import { NOTION_COLUMNS } from "@/server/notion/draft-mapping";
import { listOf, plainPropertiesSchema, textOf, type PlainProperties } from "@/server/notion/properties";
import { listImportedItems } from "@/server/repositories/notion-import-items";
import { listPeople } from "@/server/repositories/people";
import { findProjectBySlug, listAllVisibleProjects, listDraftProjects } from "@/server/repositories/projects";
import { toInput } from "@/server/sheets/enrich";
import { splitPeople } from "@/server/sheets/sheet-project";
import { ImportPeople } from "@/server/services/import-people";
import { saveProject } from "@/server/services/projects";

const ACTOR = "system:notion-backfill";

export interface BackfillChange {
  title: string;
  slug: string;
  designersAdded: string[];
  nature?: "internal";
  status: "would_update" | "updated" | "failed";
  reason?: string;
}

export interface NotionBackfillReport {
  pages: number;
  changes: BackfillChange[];
  people: ReturnType<ImportPeople["summary"]>;
}

/** The names a Notion page lists as working on it: its Resource text and Assignee people. */
export function resourceNames(properties: PlainProperties): string[] {
  return [...splitPeople(textOf(properties, NOTION_COLUMNS.resource)), ...listOf(properties, NOTION_COLUMNS.assignee)];
}

/**
 * Reads two Notion columns the first import skipped into the projects it
 * made: Resource and Assignee become designers (people are created when
 * nobody has the name), and Project Nature "Internal" marks the project
 * internal. Only adds; never removes a designer or changes a lead.
 */
export async function runNotionBackfill({ dryRun, log }: { dryRun: boolean; log: Logger }): Promise<NotionBackfillReport> {
  const items = (await listImportedItems())
    .filter((item) => item.project_id)
    .map((item) => ({ ...item, properties: plainPropertiesSchema.parse(item.properties) }));
  const people = new ImportPeople(await listPeople(), { actor: ACTOR, dryRun });
  await people.settle(
    items.flatMap((item) => resourceNames(item.properties)),
    "designer",
  );

  const byId = new Map<string, Project>([...(await listAllVisibleProjects()), ...(await listDraftProjects())].map((project) => [project.id, project]));
  const changes: BackfillChange[] = [];
  for (const item of items) {
    const known = item.project_id ? byId.get(item.project_id) : undefined;
    if (!known) continue;
    // Re-read before writing so an edit made in the app meanwhile isn't saved over.
    const project = dryRun ? known : await findProjectBySlug(known.slug, { includeDrafts: true });
    if (!project) continue;

    const added = people.idsFor(resourceNames(item.properties)).filter((id) => id !== project.lead_designer && !project.designers.includes(id));
    const internal = /^internal$/i.test(textOf(item.properties, NOTION_COLUMNS.nature) ?? "") && project.project_nature !== "internal";
    if (added.length === 0 && !internal) continue;

    const change: BackfillChange = {
      title: item.title,
      slug: project.slug,
      designersAdded: added.map((id) => people.nameOf(id)),
      ...(internal && { nature: "internal" as const }),
      status: "would_update",
    };
    if (!dryRun) {
      const saved = await saveProject(
        { ...toInput(project), designers: [...project.designers, ...added], ...(internal && { project_nature: "internal" as const }) },
        { actor: ACTOR, reviewStatus: project.review_status, source: project.source, notionPageId: project.notion_page_id ?? null },
      );
      change.status = saved.ok ? "updated" : "failed";
      if (!saved.ok)
        change.reason = saved.error.kind === "invalid" ? saved.error.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ") : "unknown people";
      log.info("notion backfill", { slug: project.slug, status: change.status });
    }
    changes.push(change);
  }
  return { pages: items.length, changes, people: people.summary() };
}
