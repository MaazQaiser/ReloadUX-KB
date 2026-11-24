import { describe, expect, it, vi } from "vitest";
import { ASK_DAILY_LIMIT } from "@/lib/constants";
import * as conversations from "@/server/repositories/conversations";
import { checkAskAllowance } from "./ask-limits";

vi.mock("@/server/repositories/conversations");

const NOW = new Date("2026-11-24T12:00:00Z");
const user = { id: "64b7f0c2a1b2c3d4e5f60718" };

/** Counts per window: the day window is asked first, then the minute window. */
function counts(day: number, minute: number, oldestMinute = new Date(NOW.getTime() - 50_000), oldestDay = new Date(NOW.getTime() - 3_600_000)) {
  vi.mocked(conversations.countTurnsSince).mockReset();
  vi.mocked(conversations.countTurnsSince)
    .mockResolvedValueOnce({ count: day, oldest: oldestDay })
    .mockResolvedValueOnce({ count: minute, oldest: oldestMinute });
}

describe("checkAskAllowance", () => {
  it("lets a question through under both limits", async () => {
    counts(10, 3);
    expect(await checkAskAllowance(user, 12, NOW)).toEqual({ allowed: true });
  });

  it("refuses at the per-minute limit until the oldest question is a minute old", async () => {
    counts(20, 12);
    expect(await checkAskAllowance(user, 12, NOW)).toEqual({ allowed: false, limit: "minute", retryAfterMs: 10_000 });
  });

  it("refuses at the daily limit until the oldest question that day is 24 hours old", async () => {
    counts(ASK_DAILY_LIMIT, 0);
    expect(await checkAskAllowance(user, 12, NOW)).toEqual({ allowed: false, limit: "day", retryAfterMs: 23 * 3_600_000 });
  });
});
