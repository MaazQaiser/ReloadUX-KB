import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProjectSourcePill } from "./project-source-pill";

describe("ProjectSourcePill", () => {
  it("shows Mock and Notion as text labels", () => {
    expect(renderToStaticMarkup(createElement(ProjectSourcePill, { source: "mock" }))).toContain("Mock");
    expect(renderToStaticMarkup(createElement(ProjectSourcePill, { source: "notion" }))).toContain("Notion");
  });
});
