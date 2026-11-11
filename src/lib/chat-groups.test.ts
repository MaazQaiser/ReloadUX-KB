import { describe, expect, it } from "vitest";
import { chatTime, groupChats } from "./chat-groups";

// Local times, so the test reads the same in any time zone.
const now = new Date(2026, 10, 10, 14, 30);
const chat = (id: string, at: Date) => ({ id, title: id, lastTurnAt: at.toISOString() });

describe("groupChats", () => {
  it("splits newest-first chats into Today, Yesterday, Previous 7 days and Earlier", () => {
    const chats = [
      chat("a", new Date(2026, 10, 10, 9, 5)),
      chat("b", new Date(2026, 10, 10, 0, 1)),
      chat("c", new Date(2026, 10, 9, 23, 59)),
      chat("d", new Date(2026, 10, 5, 12, 0)),
      chat("e", new Date(2026, 10, 3, 12, 0)),
      chat("f", new Date(2025, 0, 2, 12, 0)),
    ];
    expect(groupChats(chats, now).map((group) => [group.label, group.chats.map((item) => item.id)])).toEqual([
      ["Today", ["a", "b"]],
      ["Yesterday", ["c"]],
      ["Previous 7 days", ["d"]],
      ["Earlier", ["e", "f"]],
    ]);
    expect(groupChats([], now)).toEqual([]);
  });
});

describe("chatTime", () => {
  it("says a time today and yesterday, a weekday this week, and a date before", () => {
    expect(chatTime(new Date(2026, 10, 10, 9, 5).toISOString(), now)).toBe("9:05 am");
    expect(chatTime(new Date(2026, 10, 9, 18, 40).toISOString(), now)).toBe("6:40 pm");
    expect(chatTime(new Date(2026, 10, 5, 12, 0).toISOString(), now)).toBe("Thu");
    expect(chatTime(new Date(2026, 10, 3, 12, 0).toISOString(), now)).toBe("3 Nov");
    expect(chatTime(new Date(2025, 0, 2, 12, 0).toISOString(), now)).toBe("2 Jan 2025");
  });
});
