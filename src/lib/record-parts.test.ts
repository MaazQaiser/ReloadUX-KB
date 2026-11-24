import { describe, expect, it } from "vitest";
import { recordParts } from "./record-parts";

const empty = { challenge: undefined, what_we_did: undefined, outcomes: undefined, metrics: [], testimonial: undefined, visuals: [] };

describe("recordParts", () => {
  it("lists every part a full record holds, in the order a sentence says them", () => {
    const full = {
      ...empty,
      challenge: "Intake took too long.",
      metrics: [{ label: "faster intake", value: "38%" }],
      testimonial: "It changed how we work.",
      visuals: ["64b7f0c2a1b2c3d4e5f60799"],
    };
    expect(recordParts(full)).toEqual(["the story", "results in numbers", "a client quote", "screens"]);
  });

  it("counts any one story field as the story", () => {
    expect(recordParts({ ...empty, outcomes: "Shipped." })).toEqual(["the story"]);
  });

  it("returns nothing for a record that is only a summary", () => {
    expect(recordParts(empty)).toEqual([]);
  });
});
