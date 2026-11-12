import { beforeEach, describe, expect, it } from "vitest";
import type { StoredAnswer } from "@/schemas/chat";
import { findChatForUser, insertChat, listChatsForUser, renameChat, softDeleteChat, touchChat } from "@/server/repositories/chats";
import { insertConversation, listChatTurns } from "@/server/repositories/conversations";
import { resetDatabase } from "./database";

const SEHAR = "64b7f0c2a1b2c3d4e5f60718";
const ALI = "64b7f0c2a1b2c3d4e5f60719";
const at = (minutes: number) => new Date(Date.UTC(2026, 10, 10, 9, minutes));

beforeEach(resetDatabase);

describe("chats repository", () => {
  it("lists a person's chats newest first, and pages from the last one shown", async () => {
    const first = await insertChat({ userId: SEHAR, title: "Have we built any education platforms?", at: at(0) });
    const second = await insertChat({ userId: SEHAR, title: "Show me onboarding screens", at: at(5) });
    await insertChat({ userId: ALI, title: "Ali's own chat", at: at(10) });

    expect((await listChatsForUser(SEHAR, { limit: 10 })).map((chat) => chat.id)).toEqual([second.id, first.id]);
    await touchChat(first.id, SEHAR, at(20));
    expect((await listChatsForUser(SEHAR, { limit: 10 })).map((chat) => chat.id)).toEqual([first.id, second.id]);
    expect((await listChatsForUser(SEHAR, { limit: 10, before: at(20) })).map((chat) => chat.id)).toEqual([second.id]);
  });

  it("never lets one person read, rename or delete another's chat", async () => {
    const chat = await insertChat({ userId: SEHAR, title: "Sehar's chat", at: at(0) });

    expect(await findChatForUser(chat.id, ALI)).toBeNull();
    expect(await renameChat(chat.id, ALI, "Taken over")).toBeNull();
    expect(await softDeleteChat(chat.id, ALI)).toBe(false);
    expect((await findChatForUser(chat.id, SEHAR))?.title).toBe("Sehar's chat");
  });

  it("renames without moving the chat, and hides it once deleted", async () => {
    const chat = await insertChat({ userId: SEHAR, title: "Old name", at: at(0) });
    const renamed = await renameChat(chat.id, SEHAR, "  Edtech call prep  ");
    expect(renamed).toMatchObject({ title: "Edtech call prep", last_turn_at: at(0) });
    await expect(renameChat(chat.id, SEHAR, " ")).rejects.toThrow();

    expect(await softDeleteChat(chat.id, SEHAR)).toBe(true);
    expect(await findChatForUser(chat.id, SEHAR)).toBeNull();
    expect(await listChatsForUser(SEHAR, { limit: 10 })).toEqual([]);
    expect(await softDeleteChat(chat.id, SEHAR)).toBe(false);
  });

  it("keeps each turn's shown answer with its chat, for its owner only", async () => {
    const chat = await insertChat({ userId: SEHAR, title: "Education", at: at(0) });
    const answer: StoredAnswer = {
      verdict: "yes",
      projects: [{ slug: "admitly", name: "Admitly", industry: "education", product_types: ["web_app"], why: "An admissions platform.", links: [], source: "mock" }],
      records: [{ slug: "admitly", name: "Admitly" }],
      blocks: [{ kind: "follow_ups", questions: ["Who worked on Admitly?"] }],
      text: "Yes. 1 education project on record.",
    };
    const turn = { user_id: SEHAR, verdict: "yes" as const, project_slugs: ["admitly"], tools_called: [], latency_ms: 10, preview: true, chat_id: chat.id };
    await insertConversation({ ...turn, turn_id: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b11", question: "Second", answer, created_at: at(2) });
    await insertConversation({ ...turn, turn_id: "0b6f1c1e-5c47-4b5e-9a39-1d3c8f2a9b10", question: "First", answer, created_at: at(1) });

    const turns = await listChatTurns(chat.id, SEHAR);
    expect(turns.map((saved) => saved.question)).toEqual(["First", "Second"]);
    expect(turns[0]?.answer).toEqual(answer);
    expect(await listChatTurns(chat.id, ALI)).toEqual([]);
  });
});
