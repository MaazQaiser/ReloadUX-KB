import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { AnswerBlock, BlockOf } from "@/schemas/answer-blocks";
import { askEventSchema } from "@/schemas/answer";
import type { User } from "@/schemas/user";
import { createLogger } from "@/server/logger";
import { streamPreviewAnswer } from "@/server/services/preview/answer";
import { applyEvent, historyFrom, latestSuggestions, newTurn, type Turn } from "@/components/ask/ask-events";
import { ALI_JOURNEY, SEHAR_JOURNEY, type TourScript } from "@/components/ask/tour/script";
import { seedDatabase } from "../../scripts/seed/run";
import { resetDatabase } from "./database";

// The designed screens are written here, never into .data/uploads.
process.env.UPLOADS_DIR = mkdtempSync(join(tmpdir(), "reloadux-tour-"));

const user = { id: "64b7f0c2a1b2c3d4e5f60718", role: "viewer" } as User;

beforeAll(async () => {
  await resetDatabase();
  await seedDatabase({ dryRun: false, log: createLogger({ level: "error", write: () => {} }), visuals: true });
});

function block<K extends AnswerBlock["kind"]>(turn: Turn, kind: K): BlockOf<K> {
  const found = turn.blocks.find((candidate): candidate is BlockOf<K> => candidate.kind === kind);
  if (!found) throw new Error(`no ${kind} block in ${turn.blocks.map((b) => b.kind).join(", ")}`);
  return found;
}

/** Asks as the chat does: with the history it would send, folding each event into the turn. */
async function ask(key: string, question: string, earlier: readonly Turn[]): Promise<Turn> {
  let turn = newTurn(key, question, historyFrom(earlier));
  for await (const event of streamPreviewAnswer(question, user, { history: turn.history, statusMinMs: 0 })) {
    expect(askEventSchema.safeParse(event).success, JSON.stringify(event)).toBe(true);
    turn = { ...turn, ...applyEvent(turn, event) };
  }
  return turn;
}

const slugs = (turn: Turn) => turn.projects.map((project) => project.slug);

/** What each step of the tour must show, so its caption is always true. */
const EXPECT: Record<string, (turn: Turn) => void> = {
  list: (turn) => {
    expect(turn.verdict).toBe("yes");
    expect(slugs(turn).sort()).toEqual(["admitly", "fluentry", "learnloop", "shiftready"]);
  },
  which: (turn) => expect(block(turn, "choices").options.map((option) => option.label)).toContain("Admitly"),
  brief: (turn) => {
    expect(block(turn, "brief").slug).toBe("admitly");
    expect(turn.blocks.map((b) => b.kind)).toEqual(expect.arrayContaining(["team", "links", "visuals"]));
  },
  team: (turn) => {
    expect(block(turn, "deliverables").slug).toBe("admitly");
    expect(block(turn, "team").members.map((member) => member.role)).toContain("Delivery lead");
  },
  links: (turn) => expect(block(turn, "links").groups.length).toBeGreaterThan(0),
  screens: (turn) => {
    const grid = block(turn, "screens");
    expect(new Set(grid.items.map((item) => item.slug))).toEqual(new Set(["admitly", "fluentry"]));
    expect(grid.items.find((item) => item.slug === "fluentry")?.nda).toBe(true);
  },
  "client-safe": (turn) => {
    expect(block(turn, "brief")).toMatchObject({ slug: "fluentry", client_safe: true });
    expect(JSON.stringify(turn.blocks)).not.toContain("Fluentry GmbH");
  },
  partly: (turn) => {
    expect(turn.verdict).toBe("partly");
    expect(turn.criteria?.some((criterion) => !criterion.met)).toBe(true);
  },
  no: (turn) => {
    expect(turn.verdict).toBe("no");
    expect(block(turn, "closest_match").slug).toBe("questline");
  },
  retry: (turn) => {
    expect(turn.verdict).toBeNull();
    expect(turn.projects.length).toBeGreaterThan(0);
  },
  "out-of-scope": (turn) => {
    expect(turn.verdict).toBeNull();
    expect(turn.projects).toEqual([]);
    expect(block(turn, "search_scope").checked).toBeGreaterThan(0);
  },
};

/** What each step of Ali's journey must show. */
const ALI_EXPECT: Record<string, (turn: Turn) => void> = {
  "healthcare-screens": (turn) => {
    const grid = block(turn, "screens");
    expect(new Set(grid.items.map((item) => item.slug))).toEqual(new Set(["calmly-care"]));
    expect(grid.items.every((item) => item.nda)).toBe(true);
  },
  "all-screens": (turn) => {
    const grid = block(turn, "screens");
    expect(new Set(grid.items.map((item) => item.slug)).size).toBeGreaterThan(2);
    expect(grid.see_all?.href).toBe("/projects/visuals?flow=onboarding");
  },
  "open-project": (turn) => {
    expect(block(turn, "brief").slug).toBe("fluentry");
    expect(turn.blocks.map((b) => b.kind).slice(0, 2)).toEqual(["brief", "visuals"]);
  },
  team: (turn) => expect(block(turn, "team").slug).toBe("fluentry"),
  files: (turn) => expect(block(turn, "links").groups.map((group) => group.group)).toContain("Figma"),
  pattern: (turn) => {
    expect(turn.verdict).toBe("yes");
    expect(turn.projects.map((project) => project.slug)).toContain("ledgerly");
  },
  typo: (turn) => expect(turn.text).toBe("**I don't have a project called “Ledgerley”.** Did you mean **Ledgerly**?"),
  "no-screens": (turn) => {
    expect(turn.blocks.some((b) => b.kind === "screens")).toBe(false);
    expect(turn.text).toMatch(/^\*\*No checkout screens from healthcare projects yet\.\*\*/);
  },
};

const JOURNEYS: { script: TourScript; expect: Record<string, (turn: Turn) => void> }[] = [
  { script: SEHAR_JOURNEY, expect: EXPECT },
  { script: ALI_JOURNEY, expect: ALI_EXPECT },
];

describe.each(JOURNEYS)("$script.title on the seeded records", ({ script, expect: expectations }) => {
  it("has an expectation for every step", () => {
    expect(script.steps.map((step) => step.id).sort()).toEqual(Object.keys(expectations).sort());
  });

  it("answers every step as its caption says, and offers every chip and follow-up the tour presses", async () => {
    const turns: Turn[] = [];
    for (const step of script.steps) {
      const { action } = step;
      if (action.kind === "click") {
        const { followUps, choices } = latestSuggestions(turns);
        const offered = action.from === "choices" ? choices : followUps.map((question) => ({ label: question, question }));
        expect(offered, `step ${step.id}`).toContainEqual({ label: action.label, question: action.question });
      }
      const turn = await ask(step.id, action.question, turns);
      expect(turn.state, `step ${step.id}`).toBe("done");
      expectations[step.id]?.(turn);
      turns.push(turn);
    }
  });
});
