import { describe, expect, it } from "vitest";
import { barScale, voiceLevel } from "./voice-level";

const tone = (amplitude: number, length = 512) =>
  Uint8Array.from({ length }, (_, index) => Math.round(128 + amplitude * 127 * Math.sin((index / length) * Math.PI * 16)));

describe("voiceLevel", () => {
  it("is silent for silence and room noise", () => {
    expect(voiceLevel(new Uint8Array(512).fill(128))).toBe(0);
    expect(voiceLevel(tone(0.01))).toBe(0);
    expect(voiceLevel([])).toBe(0);
  });

  it("rises with the voice and tops out at 1", () => {
    const soft = voiceLevel(tone(0.05));
    const normal = voiceLevel(tone(0.15));
    expect(soft).toBeGreaterThan(0);
    expect(normal).toBeGreaterThan(soft);
    expect(voiceLevel(tone(1))).toBe(1);
  });
});

describe("barScale", () => {
  it("keeps a silent bar as a dot and a loud one full height", () => {
    expect(barScale(0)).toBeCloseTo(0.12);
    expect(barScale(1)).toBe(1);
    expect(barScale(5)).toBe(1);
    expect(barScale(-1)).toBeCloseTo(0.12);
  });
});
