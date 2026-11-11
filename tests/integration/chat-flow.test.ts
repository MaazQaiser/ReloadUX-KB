import { beforeAll, describe, expect, it } from "vitest";
import { applyEvent, historyFrom, newTurn, type Turn } from "@/components/ask/ask-events";
import type { User } from "@/schemas/user";
import { createLogger } from "@/server/logger";
import { streamAnswer } from "@/server/services/ask";
import { listRecentChats, loadChat } from "@/server/services/chats";
import { seedDatabase } from "../../scripts/seed/run";
import { resetDatabase } from "./database";

const sehar = { id: "64b7f0c2a1b2c3d4e5f60718", role: "viewer" } as User;
const ali = { id: "64b7f0c2a1b2c3d4e5f60719", role: "viewer" } as User;

beforeAll(async () => {
  await resetDatabase();
  await seedDatabase({ dryRun: false, log: createLogger({ level: "error", write: () => {} }) });
});

/** Asks as the chat does, returning the turn it built and the chat it was kept in. */
async function ask(user: User, question: string, earlier: readonly Turn[], options: { chat?: { id?: string }; previewOnly?: boolean }) {
  let turn = newTurn(crypto.randomUUID(), question, historyFrom(earlier));
  let chatId: string | undefined;
  for await (const event of streamAnswer(question, user, { history: turn.history, statusMinMs: 0, ...options })) {
    if (event.type === "chat") chatId = event.chat_id;
    turn = { ...turn, ...applyEvent(turn, event) };
  }
  return { turn, chatId };
}

describe("saved chats, end to end on the seeded records", () => {
  it("keeps a new chat's turns and reopens them exactly as they were shown", async () => {
    const first = await ask(sehar, "Have we built any education platforms?", [], { chat: {} });
    expect(first.chatId).toBeDefined();
    const chatId = first.chatId ?? "";
    // The next question continues the same chat, so no new chat is announced.
    const second = await ask(sehar, "Tell me everything about Admitly", [first.turn], { chat: { id: chatId } });
    expect(second.chatId).toBeUndefined();

    const saved = await loadChat(sehar, chatId);
    expect(saved?.chat.title).toBe("Have we built any education platforms?");
    expect(saved?.turns.map((turn) => turn.question)).toEqual(["Have we built any education platforms?", "Tell me everything about Admitly"]);
    for (const [index, shown] of [first.turn, second.turn].entries()) {
      const stored = saved?.turns[index]?.answer;
      expect(stored).toEqual({
        verdict: shown.verdict,
        ...(shown.criteria && { criteria: shown.criteria }),
        projects: shown.projects,
        records: shown.records,
        blocks: shown.blocks,
        text: shown.text,
      });
      expect(saved?.turns[index]?.turnId).toBe(shown.turnId);
    }
    expect((await listRecentChats(sehar)).chats.map((chat) => chat.id)).toContain(chatId);
  });

  it("never shows one person's chat to another, and starts them a new one instead", async () => {
    const mine = await ask(sehar, "Have we built a VR game?", [], { chat: {} });
    const chatId = mine.chatId ?? "";
    expect(await loadChat(ali, chatId)).toBeNull();

    const theirs = await ask(ali, "Who worked on Admitly?", [], { chat: { id: chatId } });
    expect(theirs.chatId).toBeDefined();
    expect(theirs.chatId).not.toBe(chatId);
    expect((await loadChat(sehar, chatId))?.turns.map((turn) => turn.question)).toEqual(["Have we built a VR game?"]);
  });

  it("keeps no chat for a guided tour", async () => {
    const before = (await listRecentChats(ali)).chats.length;
    const tour = await ask(ali, "Have we built any education platforms?", [], { previewOnly: true });
    expect(tour.chatId).toBeUndefined();
    expect((await listRecentChats(ali)).chats).toHaveLength(before);
  });
});
