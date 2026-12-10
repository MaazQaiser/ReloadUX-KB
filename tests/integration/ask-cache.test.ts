import { beforeEach, describe, expect, it } from "vitest";
import type { StoredAnswer } from "@/schemas/chat";
import { findCachedAnswer, insertConversation, setConversationFeedback } from "@/server/repositories/conversations";
import { latestProjectChange } from "@/server/repositories/projects";
import { resetDatabase } from "./database";

const SEHAR = "64b7f0c2a1b2c3d4e5f60718";
const QUESTION = "Have we built a healthcare chatbot?";
const at = (minutes: number) => new Date(Date.UTC(2026, 10, 10, 9, minutes));
const answer = (text: string): StoredAnswer => ({ verdict: "no", projects: [], records: [], blocks: [], text });

async function turn(text: string, minutes: number, extra: { preview?: boolean; replay?: boolean } = {}): Promise<string> {
  const turn_id = crypto.randomUUID();
  await insertConversation({
    turn_id,
    user_id: SEHAR,
    question: QUESTION,
    verdict: "no",
    project_slugs: [],
    tools_called: extra.replay ? ["cache"] : ["search_projects"],
    latency_ms: 10,
    preview: extra.preview ?? false,
    answer: answer(text),
    created_at: at(minutes),
  });
  return turn_id;
}

const rate = (turnId: string, rating: "up" | "down") => setConversationFeedback(turnId, SEHAR, { rating });

beforeEach(resetDatabase);

describe("findCachedAnswer", () => {
  it("never replays an answer the asker marked wrong", async () => {
    await rate(await turn("No.", 0), "down");
    expect(await findCachedAnswer(SEHAR, QUESTION, { includePreview: true })).toBeNull();
  });

  it("stops replaying once a replay of that answer is marked wrong", async () => {
    await turn("No.", 0);
    await rate(await turn("No.", 5, { replay: true }), "down");
    expect(await findCachedAnswer(SEHAR, QUESTION, { includePreview: true })).toBeNull();
  });

  it("dates an answer from when it was written, not from its replays", async () => {
    await turn("No.", 0);
    await turn("No.", 30, { replay: true });
    expect((await findCachedAnswer(SEHAR, QUESTION, { includePreview: true }))?.createdAt).toEqual(at(0));
  });

  it("skips preview answers when the agent is answering", async () => {
    await turn("Preview says no.", 0, { preview: true });
    expect(await findCachedAnswer(SEHAR, QUESTION, { includePreview: false })).toBeNull();
    expect((await findCachedAnswer(SEHAR, QUESTION, { includePreview: true }))?.answer.text).toBe("Preview says no.");
  });

  it("prefers a thumbs-up answer over a newer one", async () => {
    await rate(await turn("Liked.", 0), "up");
    await turn("Newer.", 10);
    expect((await findCachedAnswer(SEHAR, QUESTION, { includePreview: true }))?.answer.text).toBe("Liked.");
  });
});

describe("latestProjectChange", () => {
  it("is null with no projects", async () => {
    expect(await latestProjectChange()).toBeNull();
  });
});
