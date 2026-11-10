import { describe, expect, it } from "vitest";
import { isFilled, propertiesToPlain, propertyToPlain } from "./properties";
import { richTextToPlain } from "./rich-text";

const text = (plain_text: string, href: string | null = null) => ({ plain_text, href });

describe("richTextToPlain", () => {
  it("keeps where links point, unless the text is already the URL", () => {
    expect(richTextToPlain([text("Dribbble - Live", "https://dribbble.com/x"), text("\n"), text("https://eminnt.ai", "https://eminnt.ai")])).toBe(
      "Dribbble - Live (https://dribbble.com/x)\nhttps://eminnt.ai",
    );
  });
});

describe("propertyToPlain", () => {
  it("flattens the property types the import reads", () => {
    expect(propertyToPlain({ type: "title", title: [text("eminnt Product")] })).toBe("eminnt Product");
    expect(propertyToPlain({ type: "rich_text", rich_text: [] })).toBeNull();
    expect(propertyToPlain({ type: "select", select: { name: "Client", color: "red" } })).toBe("Client");
    expect(propertyToPlain({ type: "select", select: null })).toBeNull();
    expect(propertyToPlain({ type: "status", status: { name: "Done" } })).toBe("Done");
    expect(propertyToPlain({ type: "multi_select", multi_select: [{ name: "B2B" }, { name: "B2C" }] })).toEqual(["B2B", "B2C"]);
    expect(propertyToPlain({ type: "date", date: { start: "2026-03-18", end: null } })).toEqual({ start: "2026-03-18" });
    expect(propertyToPlain({ type: "checkbox", checkbox: true })).toBe("yes");
    expect(propertyToPlain({ type: "number", number: 4 })).toBe("4");
    expect(propertyToPlain({ type: "formula", formula: { type: "string", string: null } })).toBeNull();
  });

  it("keeps people's names only, never emails", () => {
    const people = { type: "people", people: [{ object: "user", name: "Sara Malik", person: { email: "sara@example.com" } }, { object: "user" }] };
    expect(propertyToPlain(people)).toEqual(["Sara Malik"]);
    expect(JSON.stringify(propertyToPlain(people))).not.toContain("@");
  });

  it("ignores types the import doesn't use", () => {
    expect(propertyToPlain({ type: "relation", relation: [{ id: "x" }] })).toBeNull();
    expect(propertyToPlain({ type: "created_by", created_by: { name: "Someone" } })).toBeNull();
  });

  it("throws on a property whose value doesn't match its type", () => {
    expect(() => propertyToPlain({ type: "multi_select", multi_select: "B2B" })).toThrow();
  });
});

describe("propertiesToPlain", () => {
  it("trims stray spaces from column names", () => {
    expect(propertiesToPlain({ "Assignee ": { type: "people", people: [{ name: "Omar" }] } })).toEqual({ Assignee: ["Omar"] });
  });
});

describe("isFilled", () => {
  it("counts only values with content", () => {
    expect([null, [], "  ", "x", ["a"], { start: "2026-01-01" }].map(isFilled)).toEqual([false, false, false, true, true, true]);
  });
});
