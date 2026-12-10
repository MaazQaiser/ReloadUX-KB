import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { LIBRARY_CACHE_LIFE, LIBRARY_CACHE_TAGS, type LibraryCacheTag } from "@/lib/constants";
import type { Pagination, ProjectFilters } from "@/schemas/project-filters";
import { listPeopleForForm } from "@/server/services/people";
import { getGridFilterOptions, getProjectDetail, listProjectOptions, listProjectsForGrid } from "@/server/services/projects";
import { getTagCatalog } from "@/server/services/tags";
import { getProjectGallery, listFigmaFilesByProject } from "@/server/services/visuals";

/*
 * Cached reads of the library for pages. The same for every signed-in user,
 * so pages check the session first and then read through these. Services stay
 * uncached because the CLI and tests call them outside Next, where cacheTag
 * and cacheLife don't exist. Each read is tagged with every kind of data it
 * shows, so a write to any of them (see invalidate.ts) clears it.
 */

function cachedAs(...parts: LibraryCacheTag[]): void {
  cacheLife(LIBRARY_CACHE_LIFE);
  cacheTag(...parts.map((part) => LIBRARY_CACHE_TAGS[part]));
}

export async function cachedTagCatalog() {
  "use cache";
  cachedAs("tags");
  return getTagCatalog();
}

export async function cachedGridFilterOptions() {
  "use cache";
  cachedAs("projects", "people");
  return getGridFilterOptions();
}

export async function cachedProjectsForGrid(filters: ProjectFilters, pagination: Pagination) {
  "use cache";
  cachedAs("projects", "people", "visuals");
  return listProjectsForGrid(filters, pagination);
}

export async function cachedProjectDetail(slug: string) {
  "use cache";
  cachedAs("projects", "people");
  return getProjectDetail(slug);
}

export async function cachedProjectGallery(projectId: string) {
  "use cache";
  cachedAs("visuals");
  return getProjectGallery(projectId);
}

export async function cachedPeopleForForm() {
  "use cache";
  cachedAs("people");
  return listPeopleForForm();
}

export async function cachedProjectOptions() {
  "use cache";
  cachedAs("projects");
  return listProjectOptions();
}

export async function cachedFigmaFilesByProject() {
  "use cache";
  cachedAs("projects");
  return listFigmaFilesByProject();
}
