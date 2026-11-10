import { mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { detectImageKind } from "@/lib/image-type";
import { getDb } from "@/server/db/client";
import { people, projects, visuals } from "@/server/db/schema";
import { createLogger } from "@/server/logger";
import { getProjectDetail } from "@/server/services/projects";
import { getProjectGallery } from "@/server/services/visuals";
import { getImageStore } from "@/server/storage";
import { SEED_PEOPLE, SEED_PROJECTS } from "../../scripts/seed/data";
import { seedDatabase } from "../../scripts/seed/run";
import { SCREEN_PROJECTS } from "../../scripts/seed/screens/projects";
import { seedScreens } from "../../scripts/seed/visuals";
import { resetDatabase } from "./database";

const UPLOADS_DIR = mkdtempSync(join(tmpdir(), "reloadux-seed-uploads-"));
process.env.UPLOADS_DIR = UPLOADS_DIR;

const log = createLogger({ level: "error", write: () => {} });
const SCREEN_COUNT = SCREEN_PROJECTS.reduce((sum, project) => sum + project.screens.length, 0);

async function counts() {
  const db = await getDb();
  return {
    people: await db.$count(people),
    projects: await db.$count(projects),
  };
}

async function visualCount() {
  return (await getDb()).$count(visuals);
}

function storedFiles(): string[] {
  return readdirSync(UPLOADS_DIR, { recursive: true, encoding: "utf8" }).filter((path) => path.endsWith(".jpg"));
}

async function gallery(slug: string) {
  const detail = await getProjectDetail(slug);
  if (!detail) throw new Error(`expected ${slug} to be seeded`);
  return { project: detail.project, screens: await getProjectGallery(detail.project.id) };
}

beforeEach(async () => {
  await resetDatabase();
});

describe("seedDatabase", () => {
  it("writes nothing on a dry run", async () => {
    expect(await seedDatabase({ dryRun: true, log })).toMatchObject({ dryRun: true });
    expect(await counts()).toEqual({ people: 0, projects: 0 });
  });

  it("seeds every person and project, with people linked by id", async () => {
    await seedDatabase({ dryRun: false, log });

    expect(await counts()).toEqual({ people: SEED_PEOPLE.length, projects: SEED_PROJECTS.length });
    const detail = await getProjectDetail("calmly-care");
    expect(detail?.people.lead_designer?.slug).toBe("sara-malik");
    expect(detail?.people.designers.map((person) => person.slug)).toEqual(["hamza-tariq"]);
    expect(detail?.people.account_manager?.slug).toBe("zara-iqbal");
  });

  it("links each team member to their role, in listed order", async () => {
    await seedDatabase({ dryRun: false, log });

    const team = (await getProjectDetail("admitly"))?.people.team.map(({ role, person }) => [role, person.slug]);
    expect(team).toEqual([
      ["delivery_lead", "usman-raza"],
      ["product_manager", "mehwish-khan"],
      ["ux_researcher", "rabia-anwar"],
      ["front_end_developer", "faisal-javed"],
      ["back_end_developer", "kamran-aziz"],
      ["qa_engineer", "nida-farooq"],
    ]);
  });

  it("is safe to run twice", async () => {
    await seedDatabase({ dryRun: false, log });
    const firstId = (await getProjectDetail("ledgerly"))?.project.id;
    await seedDatabase({ dryRun: false, log });

    expect(await counts()).toEqual({ people: SEED_PEOPLE.length, projects: SEED_PROJECTS.length });
    expect((await getProjectDetail("ledgerly"))?.project.id).toBe(firstId);
  });
});

describe("seedDatabase with visuals", () => {
  it("has designed screens for every seeded project", () => {
    expect(SCREEN_PROJECTS.map((project) => project.slug).sort()).toEqual(SEED_PROJECTS.map((project) => project.slug).sort());
    expect(new Set(seedScreens().map((screen) => screen.key)).size).toBe(SCREEN_COUNT);
  });

  it("leaves visuals out unless they're asked for", async () => {
    expect(await seedDatabase({ dryRun: false, log })).toMatchObject({ visuals: 0 });
    expect(await visualCount()).toBe(0);
  });

  it("adds every screen with its caption and flow, and one cover per project", async () => {
    expect(await seedDatabase({ dryRun: false, log, visuals: true })).toMatchObject({ visuals: SCREEN_COUNT });

    for (const expected of SCREEN_PROJECTS) {
      const { project, screens } = await gallery(expected.slug);
      expect(screens.map(({ caption, flow }) => ({ caption, flow }))).toEqual(expected.screens.map(({ caption, flow }) => ({ caption, flow })));
      expect(screens.filter((screen) => screen.is_cover).map((screen) => screen.id)).toEqual([screens[0]?.id]);
      expect(project.visuals).toHaveLength(expected.screens.length);
    }
    const [first] = (await gallery("admitly")).screens;
    expect(first?.url).toMatch(/^\/api\/files\/projects\/admitly\/[a-f0-9-]{36}\.jpg$/);
    const bytes = await getImageStore().get(first?.url.replace("/api/files/", "") ?? "");
    expect(bytes && detectImageKind(bytes)).toBe("jpeg");
  });

  it("adds nothing on a second run", async () => {
    await seedDatabase({ dryRun: false, log, visuals: true });
    const firstRun = (await gallery("calmly-care")).screens.map((screen) => screen.id);

    expect(await seedDatabase({ dryRun: false, log, visuals: true })).toMatchObject({ visuals: 0 });
    expect(await visualCount()).toBe(SCREEN_COUNT);
    expect((await gallery("calmly-care")).screens.map((screen) => screen.id)).toEqual(firstRun);
  });

  it("checks the screens and counts them, but writes nothing on a dry run", async () => {
    const filesBefore = storedFiles().length;
    expect(await seedDatabase({ dryRun: true, log, visuals: true })).toMatchObject({ dryRun: true, visuals: SCREEN_COUNT });
    expect(await seedDatabase({ dryRun: true, log })).toMatchObject({ dryRun: true, visuals: 0 });
    expect(await visualCount()).toBe(0);
    expect(storedFiles()).toHaveLength(filesBefore);
  });
});
