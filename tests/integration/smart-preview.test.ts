import { beforeAll, describe, expect, it } from "vitest";
import type { AnswerBlock, BlockOf } from "@/schemas/answer-blocks";
import { askEventSchema, type AskEvent, type AskHistoryTurn } from "@/schemas/answer";
import type { User } from "@/schemas/user";
import { STARTER_QUESTIONS } from "@/lib/constants";
import { createLogger } from "@/server/logger";
import { streamPreviewAnswer } from "@/server/services/preview/answer";
import { seedDatabase } from "../../scripts/seed/run";
import { resetDatabase } from "./database";

const user = { id: "64b7f0c2a1b2c3d4e5f60718", role: "viewer" } as User;
const UNCLEAR = "I couldn't tell what to look for";

beforeAll(async () => {
  await resetDatabase();
  await seedDatabase({ dryRun: false, log: createLogger({ level: "error", write: () => {} }) });
});

interface Turn {
  events: AskEvent[];
  answer: Extract<AskEvent, { type: "answer" }>;
  blocks: AnswerBlock[];
  text: string;
}

async function ask(question: string, history: AskHistoryTurn[] = [], signal?: AbortSignal): Promise<Turn> {
  const events: AskEvent[] = [];
  for await (const event of streamPreviewAnswer(question, user, { history, statusMinMs: 0, signal })) events.push(event);
  for (const event of events) expect(askEventSchema.safeParse(event).success, JSON.stringify(event)).toBe(true);
  const answer = events.find((event) => event.type === "answer");
  if (!answer) throw new Error(`no answer for "${question}"`);
  return {
    events,
    answer,
    blocks: events.flatMap((event) => (event.type === "blocks" ? event.blocks : [])),
    text: events.map((event) => (event.type === "text" ? event.delta : "")).join(""),
  };
}

function block<K extends AnswerBlock["kind"]>(turn: Turn, kind: K): BlockOf<K> {
  const found = turn.blocks.find((candidate): candidate is BlockOf<K> => candidate.kind === kind);
  if (!found) throw new Error(`no ${kind} block in ${turn.blocks.map((b) => b.kind).join(", ")}`);
  return found;
}

const kinds = (turn: Turn) => turn.blocks.map((candidate) => candidate.kind);
const slugs = (turn: Turn) => turn.answer.projects.map((project) => project.slug);
const historyOf = (question: string, turn: Turn): AskHistoryTurn => ({
  question,
  answer: turn.text,
  projects: turn.answer.records.map((record) => record.slug),
});

describe("streamPreviewAnswer: Sehar's journey", () => {
  it("1. lists every education project, newest first, with a link to see them all", async () => {
    const turn = await ask("Have we built any education platforms?");

    expect(turn.events.map((event) => event.type)).toEqual(["status", "status", "answer", "blocks", "text", "done"]);
    expect(turn.answer.verdict).toBe("yes");
    expect(slugs(turn)).toEqual(["shiftready", "fluentry", "admitly", "learnloop"]);
    expect(turn.answer.projects[1]).toMatchObject({ name: "Fluentry", nda: true, year: 2025, lead_designer: "Hamza Tariq" });
    expect(block(turn, "project_list")).toMatchObject({ total: 4, see_all: { href: "/projects?industry=education" } });
    expect(block(turn, "follow_ups").questions).toHaveLength(3);
    expect(turn.text).toMatch(/^\*\*4 education projects\*\*, newest first\./);
    expect(turn.text).toContain("**Where to start.**");
    expect(turn.text).toContain("Fluentry is under NDA");
  });

  it("2. tells everything about one project, and says what isn't recorded", async () => {
    const turn = await ask("Tell me everything about Admitly");

    expect(turn.answer).toMatchObject({ verdict: null, projects: [], records: [{ slug: "admitly", name: "Admitly" }] });
    // Screens straight after the summary: the strongest proof comes first.
    expect(kinds(turn)).toEqual(["brief", "visuals", "scope", "deliverables", "team", "links", "not_recorded", "follow_ups"]);
    expect(block(turn, "brief")).toMatchObject({ client: "Northgate University (fictional)", meta: ["education", "delivered", "2025"] });
    expect(block(turn, "not_recorded").fields).toEqual(["visuals"]);
    expect(turn.text).toBe(
      [
        "**Admitly**: an education web app and dashboard for Northgate University (fictional), delivered in June 2025 after 24 weeks.",
        "",
        "**At a glance**",
        "• For an international applicant and an admissions officer",
        "• 9 people, from research to front-end code",
        "• 4 flows on file",
        "• Results: 62% fewer status emails and 2 more",
        "",
        "**Who to ask.** Sara Malik led the design, with Hamza Tariq.",
        "",
        // No screens are seeded here, so the closing line doesn't promise any.
        "Everything on record is below: the scope, the work, the team and the files.",
      ].join("\n"),
    );
  });

  it("3. answers 'what was in it?' about the project the last turn showed", async () => {
    const first = await ask("Tell me everything about Admitly");
    const turn = await ask("What was in it?", [historyOf("Tell me everything about Admitly", first)]);

    expect(kinds(turn)).toEqual(["scope", "visuals", "not_recorded", "follow_ups"]);
    expect(block(turn, "scope").challenge).toContain("spreadsheets");
  });

  it("4. says what we built and who worked on it, role by role", async () => {
    const turn = await ask("What did we build for Admitly, and who worked on it?");

    expect(kinds(turn)).toEqual(["deliverables", "team", "links", "follow_ups"]);
    expect(block(turn, "team").members).toContainEqual({ role: "Delivery lead", people: ["Usman Raza"] });
    expect(block(turn, "team").client_contact).toBe("Priya Nair, Director of Admissions");
    expect(turn.text).toContain("**The problem.** Applicants emailed the admissions office for status updates");
    expect(turn.text).toContain("• Our part ran from research to front-end code");
    expect(turn.text).toContain("**Who to ask.** Sara Malik led the design, with Hamza Tariq. 9 people in all, listed below.");
  });

  it("5. says No with the closest match, what it covers and what it doesn't", async () => {
    const turn = await ask("Have we built a VR game?");

    expect(turn.answer.verdict).toBe("no");
    expect(slugs(turn)).toEqual(["questline"]);
    expect(block(turn, "closest_match")).toMatchObject({ slug: "questline", covers: ["game"], missing: ["VR"] });
    expect(block(turn, "search_scope")).toEqual({ kind: "search_scope", terms: ["VR", "game"], checked: 11 });
    expect(block(turn, "follow_ups").questions).toContain("Have we built any gaming projects?");
  });
});

describe("streamPreviewAnswer: other states", () => {
  it("answers Partly, marking which parts of the question the records cover", async () => {
    const turn = await ask("Have we designed a learning app for kids?");

    expect(turn.answer.verdict).toBe("partly");
    expect(turn.answer.criteria).toEqual([
      { label: "education", met: true },
      { label: "kids", met: false },
    ]);
    expect(turn.text).toMatch(/^\*\*We've built 4 education projects, but none of the records mention “kids”\.\*\*/);
    expect(turn.text).toContain("**Who to ask.** The lead designers:");
  });

  it("asks which project when 'it' could mean several", async () => {
    const first = await ask("Have we built any education platforms?");
    const turn = await ask("Tell me everything about it", [historyOf("Have we built any education platforms?", first)]);

    expect(block(turn, "choices").options.map((option) => option.label)).toEqual(["Shiftready", "Fluentry", "Admitly", "Learnloop"]);
    expect(block(turn, "choices").options[0]?.question).toBe("Tell me everything about Shiftready");
  });

  it("gives client-safe text without the client, team or links", async () => {
    const turn = await ask("I need client-safe text about Fluentry for a proposal.");

    expect(kinds(turn)).toEqual(["brief", "follow_ups"]);
    expect(block(turn, "brief")).toMatchObject({ client_safe: true, client: null, testimonial: null });
    expect(block(turn, "brief").summary).not.toContain("Fluentry GmbH");
  });

  it("lists a person's projects without a verdict", async () => {
    const turn = await ask("Which projects did Ayesha Noor work on?");

    expect(turn.answer.verdict).toBeNull();
    expect(new Set(slugs(turn))).toEqual(new Set(["ledgerly", "peoplepath-hrms", "learnloop", "casebook"]));
  });

  it("answers every welcome suggestion", async () => {
    for (const starter of STARTER_QUESTIONS) {
      const turn = await ask(starter);
      expect(turn.text, starter).not.toContain(UNCLEAR);
    }
    const led = await ask("Which projects did Sara Malik lead?");
    expect(led.answer.verdict).toBeNull();
    expect(slugs(led)).toContain("admitly");
  });

  it("says nothing matches, without guessing, for questions the records can't answer", async () => {
    const turn = await ask("What is our office wifi password?");

    expect(turn.answer).toMatchObject({ verdict: null, projects: [] });
    expect(kinds(turn)).toEqual(["search_scope", "follow_ups"]);
    expect(turn.text).toContain("Nothing we've built matches");
  });

  it("asks 'did you mean' for a misspelt project name, with the corrected question first", async () => {
    const turn = await ask("Tell me everything about Admitley");
    expect(turn.answer).toMatchObject({ verdict: null, projects: [] });
    expect(turn.text).toBe("**I don't have a project called “Admitley”.** Did you mean **Admitly**?");
    expect(block(turn, "follow_ups").questions[0]).toBe("Tell me everything about Admitly");
    // The corrected question answers.
    const corrected = await ask(block(turn, "follow_ups").questions[0] ?? "");
    expect(block(corrected, "brief").slug).toBe("admitly");
  });

  it("stops before answering once the request is aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const events: AskEvent[] = [];
    for await (const event of streamPreviewAnswer("Have we built any education platforms?", user, { statusMinMs: 0, signal: controller.signal })) {
      events.push(event);
    }
    expect(events.some((event) => event.type === "answer" || event.type === "done")).toBe(false);
  });
});

describe("follow-ups", () => {
  it("every suggested follow-up gets a real answer", async () => {
    const starts = ["Have we built any education platforms?", "Tell me everything about Fluentry", "Have we built a VR game?"];
    for (const question of starts) {
      const turn = await ask(question);
      for (const followUp of block(turn, "follow_ups").questions) {
        const next = await ask(followUp, [historyOf(question, turn)]);
        expect(next.text, followUp).not.toContain(UNCLEAR);
        expect(next.text, followUp).not.toContain("Nothing we've built matches");
      }
    }
  });
});
