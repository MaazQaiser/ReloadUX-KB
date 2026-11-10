import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import { logger } from "@/server/logger";
import { SCREENS_OUT_DIR, screenFileName } from "./files";
import { SCREEN_PROJECTS } from "./projects";
import { renderScreenHtml } from "./templates";

/**
 * Renders every seeded project's screens to JPEGs with the Chromium that
 * Playwright already installs for e2e. Run it after changing a template or
 * a project's content, then commit scripts/seed/screens/out.
 *
 *   pnpm seed:screens                 # all projects
 *   pnpm seed:screens --only ledgerly # one project
 */
const log = logger.child({ script: "seed-screens" });
const VIEWPORT = { width: 1440, height: 900 };
const JPEG_QUALITY = 82;

async function main(): Promise<number> {
  const { values } = parseArgs({ options: { only: { type: "string" } }, strict: true });
  const projects = SCREEN_PROJECTS.filter((project) => !values.only || project.slug === values.only);
  if (projects.length === 0) {
    log.error("no project matches --only", { only: values.only });
    return 1;
  }

  await mkdir(SCREENS_OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
    // The mock-ups are self-contained; refusing every request proves it.
    await page.route("**/*", (route) => route.abort());
    let rendered = 0;
    for (const project of projects) {
      for (const [index, screen] of project.screens.entries()) {
        await page.setContent(renderScreenHtml(screen.spec, project.brand), { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: join(SCREENS_OUT_DIR, screenFileName(project.slug, index)), type: "jpeg", quality: JPEG_QUALITY });
        rendered += 1;
      }
    }
    log.info("rendered screens", { rendered, folder: SCREENS_OUT_DIR });
    return 0;
  } finally {
    await browser.close();
  }
}

main()
  .catch((error: unknown) => {
    log.error("rendering screens failed", { error });
    return 1;
  })
  .then((code) => {
    process.exitCode = code;
  });
