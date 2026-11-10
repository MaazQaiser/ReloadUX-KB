import "server-only";
import { err, ok, type Result } from "@/lib/result";
import type { Project } from "@/schemas/project";
import type { User } from "@/schemas/user";
import type { ImportItem } from "@/schemas/notion-import";
import { listImportItemsByProjectIds } from "@/server/repositories/notion-import-items";
import { approveProjectById, listDraftProjects } from "@/server/repositories/projects";

export async function listDrafts(): Promise<Project[]> {
  return listDraftProjects();
}

/** Where an imported draft came from and what to check, for the review screen. Only the fields it shows. */
export type DraftImportInfo = Pick<ImportItem, "notion_url" | "notes">;

export async function listDraftImportInfo(projectIds: readonly string[]): Promise<Record<string, DraftImportInfo>> {
  const items = await listImportItemsByProjectIds(projectIds);
  return Object.fromEntries(items.flatMap((item) => (item.project_id ? [[item.project_id, { notion_url: item.notion_url, notes: item.notes }]] : [])));
}

/** Makes a draft visible as it stands. To change it first, edit it: saving an edit also approves. */
export async function approveDraft(admin: User, id: string): Promise<Result<Project, "not_found">> {
  const approved = await approveProjectById(id, admin.id);
  return approved ? ok(approved) : err("not_found");
}
