import { describe, expect, it } from "vitest";
import { parseRichText, parseSpans, toPlainText } from "./rich-text";

const brief = [
  "**Admitly**: an education web app and dashboard, delivered in June 2025.",
  "",
  "**What we built**",
  "• For international applicants and admissions officers",
  "- Our part ran from research to dev handoff",
  "",
  "**What changed.** 62% fewer status emails · 48% less review time per file",
].join("\n");

describe("parseSpans", () => {
  it("marks **bold** runs and keeps the rest as typed", () => {
    expect(parseSpans("**Yes**, and **4** more")).toEqual([
      { text: "Yes", bold: true },
      { text: ", and ", bold: false },
      { text: "4", bold: true },
      { text: " more", bold: false },
    ]);
  });

  it("leaves an unmatched ** and anything that looks like markup as plain text", () => {
    expect(parseSpans("2 ** 3 <b>not bold</b>")).toEqual([{ text: "2 ** 3 <b>not bold</b>", bold: false }]);
  });
});

describe("parseRichText", () => {
  it("splits sections on blank lines and keeps a heading with its bullets", () => {
    const sections = parseRichText(brief);
    expect(sections).toHaveLength(3);
    expect(sections[1]).toEqual([
      { kind: "paragraph", lines: [[{ text: "What we built", bold: true }]] },
      {
        kind: "list",
        items: [[{ text: "For international applicants and admissions officers", bold: false }], [{ text: "Our part ran from research to dev handoff", bold: false }]],
      },
    ]);
  });

  it("reads plain text, such as the agent's answers, as paragraphs", () => {
    expect(parseRichText("Yes. Two projects fit.\nBoth are delivered.\n\nAsk Sara.")).toEqual([
      [{ kind: "paragraph", lines: [[{ text: "Yes. Two projects fit.", bold: false }], [{ text: "Both are delivered.", bold: false }]] }],
      [{ kind: "paragraph", lines: [[{ text: "Ask Sara.", bold: false }]] }],
    ]);
  });

  it("gives nothing for empty text", () => {
    expect(parseRichText("  \n\n ")).toEqual([]);
  });
});

describe("toPlainText", () => {
  it("drops the bold marks and keeps bullets for pasting", () => {
    expect(toPlainText(brief)).toBe(
      [
        "Admitly: an education web app and dashboard, delivered in June 2025.",
        "",
        "What we built",
        "• For international applicants and admissions officers",
        "• Our part ran from research to dev handoff",
        "",
        "What changed. 62% fewer status emails · 48% less review time per file",
      ].join("\n"),
    );
  });
});
