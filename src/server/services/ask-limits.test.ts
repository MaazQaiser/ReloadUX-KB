import { describe, expect, it, vi } from "vitest";
import { ASK_DAILY_LIMIT } from "@/lib/constants";
import * as reservations from "@/server/repositories/ask-reservations";
import { checkAskAllowance } from "./ask-limits";

vi.mock("@/server/repositories/ask-reservations");

const NOW = new Date("2026-11-24T12:00:00Z");
const user = { id: "64b7f0c2a1b2c3d4e5f60718" };

describe("checkAskAllowance", () => {
  it("takes a slot with the per-minute and daily limits", async () => {
    vi.mocked(reservations.reserveAskSlot).mockResolvedValueOnce({ reserved: true });
    expect(await checkAskAllowance(user, 12, NOW)).toEqual({ allowed: true });
    expect(reservations.reserveAskSlot).toHaveBeenCalledWith(user.id, NOW, { perMinute: 12, perDay: ASK_DAILY_LIMIT });
  });

  it("refuses at the per-minute limit until the oldest question is a minute old", async () => {
    vi.mocked(reservations.reserveAskSlot).mockResolvedValueOnce({ reserved: false, window: "minute", oldest: new Date(NOW.getTime() - 50_000) });
    expect(await checkAskAllowance(user, 12, NOW)).toEqual({ allowed: false, limit: "minute", retryAfterMs: 10_000 });
  });

  it("refuses at the daily limit until the oldest question that day is 24 hours old", async () => {
    vi.mocked(reservations.reserveAskSlot).mockResolvedValueOnce({ reserved: false, window: "day", oldest: new Date(NOW.getTime() - 3_600_000) });
    expect(await checkAskAllowance(user, 12, NOW)).toEqual({ allowed: false, limit: "day", retryAfterMs: 23 * 3_600_000 });
  });

  it("never asks the browser to wait less than a second", async () => {
    vi.mocked(reservations.reserveAskSlot).mockResolvedValueOnce({ reserved: false, window: "minute", oldest: new Date(NOW.getTime() - 59_999) });
    expect(await checkAskAllowance(user, 12, NOW)).toEqual({ allowed: false, limit: "minute", retryAfterMs: 1000 });
  });
});
