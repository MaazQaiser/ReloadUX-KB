import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { detectImageKind, MAX_IMAGE_BYTES } from "@/lib/image-type";
import type { Actor } from "@/schemas/common";
import { visualEditSchema, type VisualEdit } from "@/schemas/visual";
import type { Logger } from "@/server/logger";
import { findProjectBySlug, setProjectVisualMembership } from "@/server/repositories/projects";
import { insertVisual, listProjectVisuals, setCover, updateVisual } from "@/server/repositories/visuals";
import { getImageStore } from "@/server/storage";
import { SCREENS_OUT_DIR, screenFileName } from "./screens/files";
import { SCREEN_PROJECTS } from "./screens/projects";

interface SeedScreen {
  slug: string;
  file: string;
  key: string;
  edit: VisualEdit;
  cover: boolean;
}

/**
 * The storage key for a screen, derived from its project and file name so a
 * second run finds the same key. Shaped like the keys uploads get
 * (projects/<slug>/<uuid>.jpg): a name-based UUID with version 5 bits.
 */
export function screenKey(slug: string, file: string): string {
  const hex = createHash("sha256").update(`${slug}/${file}`).digest("hex");
  const variant = ((parseInt(hex.charAt(16), 16) & 0x3) | 0x8).toString(16);
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
  return `projects/${slug}/${uuid}.jpg`;
}

/** Every designed screen, in gallery order, with its caption and flow checked like an editor's edit. */
export function seedScreens(): SeedScreen[] {
  return SCREEN_PROJECTS.flatMap((project) =>
    project.screens.map((screen, index) => {
      const file = screenFileName(project.slug, index);
      return {
        slug: project.slug,
        file,
        key: screenKey(project.slug, file),
        edit: visualEditSchema.parse({ caption: screen.caption, flow: screen.flow }),
        cover: index === 0,
      };
    }),
  );
}

/** Reads a rendered screen and checks it the way uploads are checked: by size and by its bytes. */
async function readScreen(file: string): Promise<Uint8Array> {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await readFile(join(SCREENS_OUT_DIR, file)));
  } catch (error) {
    throw new Error(`screen ${file} is missing; run pnpm seed:screens`, { cause: error });
  }
  if (bytes.byteLength > MAX_IMAGE_BYTES || detectImageKind(bytes) !== "jpeg") {
    throw new Error(`screen ${file} isn't a JPEG under 10 MB`);
  }
  return bytes;
}

async function addScreen(projectId: string, screen: SeedScreen, bytes: Uint8Array, actor: Actor): Promise<void> {
  const store = getImageStore();
  // The file can outlive its row (a reset database, uploads kept), so only write it when it's missing.
  if (!(await store.get(screen.key))) await store.put(screen.key, bytes);
  const visual = await insertVisual(projectId, screen.key, actor);
  await setProjectVisualMembership(projectId, visual.id, true);
  await updateVisual(visual.id, screen.edit, actor);
  if (screen.cover) await setCover(visual);
}

/**
 * Stores the designed screens as each seeded project's visuals, the same way
 * uploads are stored. Screens already in a project's gallery are skipped,
 * so running it twice adds nothing. Returns how many screens were added.
 * A dry run only checks the files and returns how many it would add to a
 * fresh database: like the rest of the dry run, it never opens the database.
 */
export async function seedVisuals({ dryRun, log, actor }: { dryRun: boolean; log: Logger; actor: Actor }): Promise<number> {
  const screens = seedScreens();
  // Read every file first, so a missing screen stops the seed before anything is written.
  const images = await Promise.all(screens.map((screen) => readScreen(screen.file)));
  if (dryRun) {
    log.info("dry run: screens are valid, nothing written", { screens: screens.length });
    return screens.length;
  }

  const projectIds = new Map<string, string>();
  const existingKeys = new Set<string>();
  for (const slug of new Set(screens.map((screen) => screen.slug))) {
    const project = await findProjectBySlug(slug, { includeDrafts: true });
    if (!project) throw new Error(`project "${slug}" has screens but isn't seeded`);
    projectIds.set(slug, project.id);
    for (const visual of await listProjectVisuals(project.id)) existingKeys.add(visual.image_key);
  }

  let added = 0;
  for (const [index, screen] of screens.entries()) {
    const projectId = projectIds.get(screen.slug);
    const bytes = images[index];
    if (!projectId || !bytes || existingKeys.has(screen.key)) continue;
    await addScreen(projectId, screen, bytes, actor);
    added += 1;
  }
  log.info("seeded screens", { screens: screens.length, added });
  return added;
}
