import { describe, expect, it } from "vitest";
import { unavailableNotionReply } from "./reply";

describe("unavailableNotionReply", () => {
  it("says the Notion article is not available and invents no cards", () => {
    const reply = unavailableNotionReply("Airudy");
    expect(reply.cards).toEqual([]);
    expect(reply.blocks).toEqual([]);
    expect(reply.records).toEqual([]);
    expect(reply.text).toContain("This article is not available.");
    expect(reply.text).toContain("Airudy");
  });
});
