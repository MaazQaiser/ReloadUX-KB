import { beforeEach, describe, expect, it } from "vitest";
import { reserveAskSlot } from "@/server/repositories/ask-reservations";
import { resetDatabase } from "./database";

const SEHAR = "64b7f0c2a1b2c3d4e5f60718";
const ALI = "64b7f0c2a1b2c3d4e5f60719";
const NOW = new Date("2026-11-24T12:00:00Z");
const LIMITS = { perMinute: 3, perDay: 5 };
const later = (ms: number) => new Date(NOW.getTime() + ms);

beforeEach(resetDatabase);

describe("reserveAskSlot", () => {
  it("lets exactly the limit through when questions arrive together", async () => {
    const results = await Promise.all(Array.from({ length: 6 }, () => reserveAskSlot(SEHAR, NOW, LIMITS)));
    expect(results.filter((result) => result.reserved)).toHaveLength(3);
    expect(results.find((result) => !result.reserved)).toEqual({ reserved: false, window: "minute", oldest: NOW });
  });

  it("counts a question as soon as it is let through, whatever happens to it after", async () => {
    for (let i = 0; i < 3; i++) expect((await reserveAskSlot(SEHAR, NOW, LIMITS)).reserved).toBe(true);
    expect((await reserveAskSlot(SEHAR, later(1_000), LIMITS)).reserved).toBe(false);
    expect((await reserveAskSlot(SEHAR, later(61_000), LIMITS)).reserved).toBe(true);
  });

  it("applies the daily ceiling across minutes", async () => {
    for (let i = 0; i < 5; i++) expect((await reserveAskSlot(SEHAR, later(i * 61_000), LIMITS)).reserved).toBe(true);
    expect(await reserveAskSlot(SEHAR, later(10 * 61_000), LIMITS)).toEqual({ reserved: false, window: "day", oldest: NOW });
    expect((await reserveAskSlot(SEHAR, later(24 * 3_600_000 + 1), LIMITS)).reserved).toBe(true);
  });

  it("keeps each person's count separate", async () => {
    for (let i = 0; i < 3; i++) await reserveAskSlot(SEHAR, NOW, LIMITS);
    expect((await reserveAskSlot(ALI, NOW, LIMITS)).reserved).toBe(true);
  });
});
