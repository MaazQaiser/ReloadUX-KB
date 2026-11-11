import { describe, expect, it } from "vitest";
import { blocksToMarkdown, type BlockNode } from "./markdown";

const rt = (plain_text: string, href: string | null = null) => [{ plain_text, href }];
const node = (type: string, value: unknown, children: BlockNode[] = []): BlockNode => ({ type, value, children });
const para = (text: string) => node("paragraph", { rich_text: rt(text) });

describe("blocksToMarkdown", () => {
  it("renders headings, paragraphs, quotes and links", () => {
    const { markdown, truncated } = blocksToMarkdown(
      [
        node("heading_2", { rich_text: rt("Overview") }),
        node("paragraph", { rich_text: [...rt("See "), ...rt("the case study", "https://reloadux.com/case")] }),
        node("callout", { rich_text: rt("Key result: 40% faster onboarding") }),
        node("bookmark", { url: "https://eminnt.ai" }),
        node("divider", {}),
      ],
      10_000,
    );
    expect(truncated).toBe(false);
    expect(markdown).toBe(
      ["## Overview", "See the case study (https://reloadux.com/case)", "> Key result: 40% faster onboarding", "https://eminnt.ai", "---"].join("\n"),
    );
  });

  it("numbers lists and indents their children", () => {
    const { markdown } = blocksToMarkdown(
      [
        node("numbered_list_item", { rich_text: rt("Research") }, [node("bulleted_list_item", { rich_text: rt("12 interviews") })]),
        node("numbered_list_item", { rich_text: rt("Design") }),
        para("After"),
        node("numbered_list_item", { rich_text: rt("Restart") }),
      ],
      10_000,
    );
    expect(markdown).toBe(["1. Research", "  - 12 interviews", "2. Design", "After", "1. Restart"].join("\n"));
  });

  it("walks through layout blocks to their content", () => {
    const columns = node("column_list", {}, [node("column", {}, [para("Left")]), node("column", {}, [para("Right")])]);
    expect(blocksToMarkdown([columns], 10_000).markdown).toBe("Left\nRight");
  });

  it("renders table rows and to-dos", () => {
    const table = node("table", {}, [node("table_row", { cells: [rt("Metric"), rt("Value")] }), node("table_row", { cells: [rt("NPS"), rt("+18")] })]);
    const todo = node("to_do", { rich_text: rt("Ship"), checked: true });
    expect(blocksToMarkdown([table, todo], 10_000).markdown).toBe("| Metric | Value |\n| NPS | +18 |\n- [x] Ship");
  });

  it("keeps external media links but drops Notion's expiring file URLs", () => {
    const external = node("image", { type: "external", caption: rt("Dashboard"), external: { url: "https://cdn.example.com/a.png" } });
    const hosted = node("image", { type: "file", caption: [], file: { url: "https://s3.amazonaws.com/secure?X-Amz-Signature=abc" } });
    const { markdown } = blocksToMarkdown([external, hosted], 10_000);
    expect(markdown).toBe("[image: Dashboard] https://cdn.example.com/a.png\n[image]");
    expect(markdown).not.toContain("X-Amz");
  });

  it("skips empty paragraphs and unknown block types", () => {
    expect(blocksToMarkdown([para(""), node("ai_block", { anything: 1 }), para("Kept")], 10_000).markdown).toBe("Kept");
  });

  it("reports a cut instead of hiding it", () => {
    expect(blocksToMarkdown([para("x".repeat(50))], 20)).toEqual({ markdown: "x".repeat(20), truncated: true });
  });
});
