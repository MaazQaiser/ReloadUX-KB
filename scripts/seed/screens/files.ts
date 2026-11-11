import { resolve } from "node:path";

/** Rendered screens are committed here, so seeding needs no browser. Paths are from the repo root, like every pnpm script. */
export const SCREENS_OUT_DIR = resolve("scripts/seed/screens/out");

/** `<slug>-<n>.jpg`, counting from 1; screen 1 is the project's cover. */
export function screenFileName(slug: string, index: number): string {
  return `${slug}-${index + 1}.jpg`;
}
