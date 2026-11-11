import { describe, expect, it } from "vitest";
import { answerBlockSchema } from "@/schemas/answer-blocks";
import { answerCriterionSchema, answerProjectSchema, answerRecordSchema } from "@/schemas/answer";
import { SEED_PROJECTS } from "../../../../scripts/seed/data";
import { chatStateGroups } from "./fixtures";
import { tourExamples } from "./tour-fixtures";

const seeded = new Set(SEED_PROJECTS.map((project) => project.slug));
const examples = chatStateGroups(Date.UTC(2026, 10, 6)).flatMap((group) => group.examples);

describe("chat state fixtures", () => {
  it("cover every verdict, every block kind and every failure the client can show", () => {
    const verdicts = new Set(examples.map((example) => example.turn.verdict));
    const kinds = new Set(examples.flatMap((example) => example.turn.blocks.map((block) => block.kind)));
    const errors = new Set(examples.flatMap((example) => (example.turn.error ? [example.turn.error.code] : [])));

    expect(verdicts).toEqual(new Set(["yes", "partly", "no", null]));
    expect([...kinds].sort()).toEqual(answerBlockSchema.options.map((option) => option.shape.kind.value).sort());
    expect(errors).toEqual(new Set(["network", "offline", "server", "rate_limited", "refused", "incomplete", "unauthenticated"]));
  });

  it("only use shapes the stream can really carry", () => {
    for (const { id, turn } of examples) {
      for (const block of turn.blocks) expect(answerBlockSchema.safeParse(block).success, `${id}: ${block.kind}`).toBe(true);
      for (const project of turn.projects) expect(answerProjectSchema.safeParse(project).success, `${id}: ${project.slug}`).toBe(true);
      for (const record of turn.records) expect(answerRecordSchema.safeParse(record).success, id).toBe(true);
      for (const criterion of turn.criteria ?? []) expect(answerCriterionSchema.safeParse(criterion).success, id).toBe(true);
    }
  });

  it("point only at projects that exist in the seed", () => {
    const slugs = examples.flatMap(({ turn }) => [
      ...turn.projects.map((project) => project.slug),
      ...turn.records.map((record) => record.slug),
      ...turn.blocks.flatMap((block) =>
        "slug" in block ? [block.slug] : block.kind === "project_list" ? block.slugs : block.kind === "screens" ? block.items.map((item) => item.slug) : [],
      ),
    ]);
    expect(slugs.filter((slug) => !seeded.has(slug))).toEqual([]);
  });
});

describe("guided tour fixtures", () => {
  it("show the bar in every phase and every reason to wait", () => {
    const tours = tourExamples(Date.UTC(2026, 10, 10)).map((example) => example.tour);
    expect(new Set(tours.map((tour) => tour.phase))).toEqual(new Set(["intro", "typing", "answering", "reading", "clicking", "recovering"]));
    expect(new Set(tours.flatMap((tour) => (tour.hold ? [tour.hold.reason] : [])))).toEqual(
      new Set(["paused", "panel", "hidden", "takeover", "stopped", "blocked"]),
    );
  });
});
