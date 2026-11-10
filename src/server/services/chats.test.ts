import { describe, expect, it, vi } from "vitest";
import type { Chat } from "@/schemas/chat";
import type { User } from "@/schemas/user";
import * as chats from "@/server/repositories/chats";
import { chatTitle, listRecentChats, RECENT_CHATS_PAGE, startOrContinueChat } from "./chats";

vi.mock("@/server/repositories/chats");
vi.mock("@/server/repositories/conversations");

const user = { id: "64b7f0c2a1b2c3d4e5f60718", role: "viewer" } as User;
const chat = (id: string, minutes = 0): Chat => {
  const at = new Date(Date.UTC(2026, 10, 10, 9, minutes));
  return { id, user_id: user.id, title: "A chat", created_at: at, last_turn_at: at, updated_by: user.id, updated_at: at };
};

describe("chatTitle", () => {
  it("is the question, cut at a word when it's long", () => {
    expect(chatTitle("  Have we built   any education platforms? ")).toBe("Have we built any education platforms?");
    const long = "Which healthcare projects with a symptom-check chatbot and patient onboarding did Sara Malik lead in 2025 for clinics?";
    const title = chatTitle(long);
    expect(title.length).toBeLessThanOrEqual(80);
    expect(title.endsWith("…")).toBe(true);
    expect(long.startsWith(title.slice(0, -1))).toBe(true);
  });
});

describe("startOrContinueChat", () => {
  it("continues the asker's own chat", async () => {
    vi.mocked(chats.findChatForUser).mockResolvedValue(chat("64b7f0c2a1b2c3d4e5f60730"));
    expect(await startOrContinueChat(user, "Who worked on it?", "64b7f0c2a1b2c3d4e5f60730")).toMatchObject({ created: false });
    expect(chats.insertChat).not.toHaveBeenCalled();
  });

  it("starts a new chat, titled with the question, when there's none or it isn't theirs", async () => {
    vi.mocked(chats.findChatForUser).mockResolvedValue(null);
    vi.mocked(chats.insertChat).mockResolvedValue(chat("64b7f0c2a1b2c3d4e5f60731"));
    expect(await startOrContinueChat(user, "Have we built a VR game?", "64b7f0c2a1b2c3d4e5f60799")).toMatchObject({ created: true });
    expect(chats.insertChat).toHaveBeenCalledWith(expect.objectContaining({ userId: user.id, title: "Have we built a VR game?" }));
  });
});

describe("listRecentChats", () => {
  it("says when there are older chats past the page", async () => {
    const page = Array.from({ length: RECENT_CHATS_PAGE + 1 }, (_, index) => chat(`64b7f0c2a1b2c3d4e5f6${String(1000 + index).slice(-4)}`, index));
    vi.mocked(chats.listChatsForUser).mockResolvedValue(page);
    const result = await listRecentChats(user);
    expect(result.chats).toHaveLength(RECENT_CHATS_PAGE);
    expect(result.more).toBe(true);
    expect(chats.listChatsForUser).toHaveBeenCalledWith(user.id, { before: undefined, limit: RECENT_CHATS_PAGE + 1 });
  });
});
