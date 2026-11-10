import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { AnswerBlock, BlockOf } from "@/schemas/answer-blocks";
import { askEventSchema, type AskEvent } from "@/schemas/answer";
import type { User } from "@/schemas/user";
import { createLogger } from "@/server/logger";
import { streamPreviewAnswer } from "@/server/services/preview/answer";
import { seedDatabase } from "../../scripts/seed/run";
import { resetDatabase } from "./database";

// The designed screens are written here, never into .data/uploads.
process.env.UPLOADS_DIR = mkdtempSync(join(tmpdir(), "reloadux-screens-answer-"));

const user = { id: "64b7f0c2a1b2c3d4e5f60718", role: "viewer" } as User;

beforeAll(async () => {
  await resetDatabase();
  await seedDatabase({ dryRun: false, log: createLogger({ level: "error", write: () => {} }), visuals: true });
});

async function ask(question: string) {
  const events: AskEvent[] = [];
  for await (const event of streamPreviewAnswer(question, user, { statusMinMs: 0 })) {
    expect(askEventSchema.safeParse(event).success, JSON.stringify(event)).toBe(true);
    events.push(event);
  }
  const blocks = events.flatMap((event) => (event.type === "blocks" ? event.blocks : []));
  const text = events.map((event) => (event.type === "text" ? event.delta : "")).join("");
  const answer = events.find((event) => event.type === "answer");
  return { blocks, text, answer };
}

function block<K extends AnswerBlock["kind"]>(blocks: readonly AnswerBlock[], kind: K): BlockOf<K> {
  const found = blocks.find((candidate): candidate is BlockOf<K> => candidate.kind === kind);
  if (!found) throw new Error(`no ${kind} block in ${blocks.map((b) => b.kind).join(", ")}`);
  return found;
}

describe("screens as an answer, on the seeded screens", () => {
  it("answers a designer's screens question with the screens, labelled by project", async () => {
    const { blocks, text, answer } = await ask("Show me onboarding screens from healthcare apps");
    const grid = block(blocks, "screens");
    expect(grid.items.length).toBeGreaterThan(0);
    expect(new Set(grid.items.map((item) => item.slug))).toEqual(new Set(["calmly-care"]));
    expect(grid.items.every((item) => item.nda)).toBe(true);
    expect(text).toContain("Calmly Care is under NDA");
    expect(answer?.type === "answer" && answer.verdict).toBeNull();
    expect(answer?.type === "answer" && answer.records.map((record) => record.slug)).toEqual(["calmly-care"]);
  });

  it("finds onboarding screens across industries, with the way into the visual library", async () => {
    const grid = block((await ask("Show me onboarding screens")).blocks, "screens");
    expect(new Set(grid.items.map((item) => item.slug)).size).toBeGreaterThan(2);
    expect(grid.see_all?.href).toBe("/projects/visuals?flow=onboarding");
    expect(grid.items.every((item) => item.url.startsWith("/api/files/projects/"))).toBe(true);
  });

  it("says so plainly when no screen matches, and offers the projects instead", async () => {
    const { blocks, text } = await ask("Show me checkout screens from healthcare apps");
    expect(text).toMatch(/^No checkout screens from healthcare projects on record yet\./);
    expect(block(blocks, "follow_ups").questions[0]).toBe("Have we built any healthcare checkout projects?");
  });

  it("still opens one project's screens when it's named", async () => {
    const { blocks } = await ask("Show the screens for Admitly");
    expect(block(blocks, "visuals").screens.length).toBeGreaterThan(0);
    expect(blocks.some((candidate) => candidate.kind === "screens")).toBe(false);
  });
});
