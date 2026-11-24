import Anthropic from "@anthropic-ai/sdk";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { askEventSchema, type AskEvent } from "@/schemas/answer";
import type { User } from "@/schemas/user";
import { eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { conversations } from "@/server/db/schema";
import { createLogger } from "@/server/logger";
import { streamAgentAnswer } from "@/server/services/agent-answer";
import { seedDatabase } from "../../scripts/seed/run";
import { resetDatabase } from "./database";

// No Voyage: tools search by keywords, so the scripted conversation below is deterministic.
vi.mock("@/env", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/env")>()), getAiConfig: () => ({}) }));

const user = { id: "64b7f0c2a1b2c3d4e5f60799", role: "viewer" } as User;
let id = 0;
const toolUse = (name: string, input: unknown) => ({ type: "tool_use", id: `toolu_${++id}`, name, input });
const reply = (content: unknown[], stop_reason = "tool_use") =>
  ({ model: "claude-haiku-5-5", content, stop_reason, usage: { input_tokens: 1000, output_tokens: 100, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } }) as unknown as Anthropic.Beta.BetaMessage;

function scripted(...replies: Anthropic.Beta.BetaMessage[]): Anthropic {
  const create = vi.fn(async () => {
    const next = replies.shift();
    if (!next) throw new Error("no more scripted replies");
    return next;
  });
  return { beta: { messages: { create } } } as unknown as Anthropic;
}

async function collect(client: Anthropic, question: string) {
  const events: AskEvent[] = [];
  for await (const event of streamAgentAnswer(client, question, [], user)) {
    expect(askEventSchema.safeParse(event).success).toBe(true);
    events.push(event);
  }
  return events;
}

beforeAll(async () => {
  await resetDatabase();
  await seedDatabase({ dryRun: false, log: createLogger({ level: "error", write: () => {} }) });
});

describe("streamAgentAnswer", () => {
  it("streams status, then cards built from the database, then text, and logs the turn", async () => {
    const client = scripted(
      reply([toolUse("search_projects", { query: "healthcare chatbot" })]),
      reply([toolUse("submit_answer", { verdict: "yes", projects: [{ slug: "calmly-care", why: "Symptom-check chatbot for patients" }], answer: "Yes: Calmly Care has a symptom-check chatbot." })]),
    );
    const events = await collect(client, "Have we done a healthcare chatbot?");

    const words = "Yes: Calmly Care has a symptom-check chatbot.".split(" ").length;
    expect(events.map((event) => event.type)).toEqual(["status", "status", "answer", ...Array(words).fill("text"), "done"]);
    const answer = events.find((event) => event.type === "answer");
    expect(answer).toMatchObject({
      verdict: "yes",
      projects: [{ slug: "calmly-care", name: "Calmly Care", industry: "healthcare", why: "Symptom-check chatbot for patients", links: [{ label: "Main file" }, expect.anything(), expect.anything()] }],
      records: [{ slug: "calmly-care", name: "Calmly Care" }],
    });
    const done = events.at(-1);
    if (done?.type !== "done") throw new Error("expected done");
    expect(done.preview).toBe(false);

    const [logged] = await (await getDb()).select().from(conversations).where(eq(conversations.turn_id, done.turn_id));
    expect(logged).toMatchObject({ verdict: "yes", project_slugs: ["calmly-care"], tools_called: ["search_projects"], input_tokens: 2000, output_tokens: 200, preview: false });
  });

  it("turns a refusal into a friendly error and still logs the turn", async () => {
    const events = await collect(scripted(reply([], "refusal")), "Something odd");
    expect(events.at(-1)).toEqual({ type: "error", message: expect.stringContaining("rephrasing"), code: "refused" });
    const [logged] = await (await getDb()).select().from(conversations).where(eq(conversations.question, "Something odd"));
    expect(logged).toMatchObject({ verdict: null, project_slugs: [], preview: false });
  });
});

const failing = (status: number, message: string): Anthropic => {
  const error = Anthropic.APIError.generate(status, { type: "error", error: { type: "invalid_request_error", message } }, undefined, new Headers());
  return { beta: { messages: { create: vi.fn(async () => Promise.reject(error)) } } } as unknown as Anthropic;
};

describe("streamAgentAnswer when Claude can't be used", () => {
  it.each([
    ["out of credit", 400, "Your credit balance is too low to access the Anthropic API."],
    ["a bad key", 401, "invalid x-api-key"],
    ["no access", 403, "Your API key does not have permission to use the specified resource."],
  ])("says the assistant is unavailable for %s", async (_case, status, message) => {
    const events = await collect(failing(status, message), `Unavailable ${status}`);
    expect(events.at(-1)).toEqual({ type: "error", message: expect.stringContaining("unavailable"), code: "unavailable" });
  });

  it("keeps the generic message for other bad requests", async () => {
    const events = await collect(failing(400, "messages: field required"), "Bad request");
    expect(events.at(-1)).toMatchObject({ type: "error", code: "server" });
  });
});
