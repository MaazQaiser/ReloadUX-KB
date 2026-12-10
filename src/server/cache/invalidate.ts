import "server-only";
import { revalidateTag } from "next/cache";
import { LIBRARY_CACHE_TAGS, type LibraryCacheTag } from "@/lib/constants";

/**
 * Clears cached library reads after a write, so the next request reads the
 * database. Call it from server actions, route handlers or after() callbacks
 * only: outside Next (CLI, tests) there's no cache to clear and Next throws.
 * expire: 0 means nobody is served the old data, not even once.
 */
export function libraryChanged(...parts: LibraryCacheTag[]): void {
  for (const part of new Set(parts)) revalidateTag(LIBRARY_CACHE_TAGS[part], { expire: 0 });
}
