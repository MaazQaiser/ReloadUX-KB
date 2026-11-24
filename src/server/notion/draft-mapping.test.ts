import { describe, expect, it } from "vitest";
import { builtInCatalog } from "@/lib/tag-catalog";
import type { Extraction } from "@/server/ai/project-extractor";
import { buildDraft, isUseCase, slugForName } from "./draft-mapping";

const catalog = builtInCatalog();
const NOW = new Date("2026-11-10T00:00:00Z");

const extraction = (overrides: Partial<Extraction> = {}): Extraction => ({
  client_name: "Eminnt",
  country: null,
  industry: "marketing",
  product_types: ["web_app"],
  services: ["ux_ui_design"],
  ai_features: ["agentic_workflow"],
  flows: [],
  business_model: ["b2b"],
  personas: ["Content marketer"],
  summary: "An agentic content marketing platform; we designed the web app.",
  challenge: null,
  what_we_did: null,
  outcomes: null,
  testimonial: null,
  links: [],
  metrics: [],
  unmatched: [],
  conflicts: [],
  sources: [{ field: "summary", source: "page content" }],
  ...overrides,
});
const row = { "Project Name": "eminnt Product", "Start Date": { start: "2026-03-18" } };

function draftOf(result: ReturnType<typeof buildDraft>) {
  if (!result.ok) throw new Error(`expected a draft, got ${result.error}`);
  return result;
}

describe("buildDraft", () => {
  it("takes the name and dates from Notion and marks the draft NDA", () => {
    const { draft, notes } = draftOf(buildDraft(row, extraction(), catalog, "", NOW));
    expect(draft).toMatchObject({ name: "eminnt Product", slug: "eminnt-product", industry: "marketing", product_types: ["web_app"], nda: true });
    expect(draft.start_date).toEqual(new Date("2026-03-18"));
    expect(notes.warnings).toContain("Marked NDA until a reviewer confirms the client allows sharing.");
  });

  it("moves tag values we don't have to unmatched instead of failing", () => {
    const { draft, notes } = draftOf(
      buildDraft(row, extraction({ industry: "public_safety", flows: ["onboarding", "seo_audit"] }), catalog, "", NOW),
    );
    expect(draft.industry).toBe("other");
    expect(draft.flows).toEqual(["onboarding"]);
    expect(notes.unmatched).toEqual([
      { field: "industry", value: "public_safety" },
      { field: "flows", value: "seo_audit" },
    ]);
  });

  it("lists Notion's industries as unmatched whenever the draft ends up as other", () => {
    const { draft, notes } = draftOf(
      buildDraft({ ...row, Industry: ["Real Estate", "AI"] }, extraction({ industry: "other", unmatched: [{ field: "industry", value: "AI" }] }), catalog, "", NOW),
    );
    expect(draft.industry).toBe("other");
    expect(notes.unmatched).toEqual([
      { field: "industry", value: "AI" },
      { field: "industry", value: "Real Estate" },
    ]);
  });

  it("keeps only links that appear in the source, filed by kind", () => {
    const source = "Live Website Links: eminnt.ai (https://eminnt.ai)\nDribbble - Live (https://dribbble.com/shots/1)";
    const { draft, notes } = draftOf(
      buildDraft(
        row,
        extraction({
          links: [
            { kind: "live", label: "eminnt.ai", url: "https://eminnt.ai" },
            { kind: "case_study", label: "Dribbble", url: "https://dribbble.com/shots/1" },
            { kind: "figma", label: "Design", url: "https://figma.com/invented" },
          ],
        }),
        catalog,
        source,
        NOW,
      ),
    );
    expect(draft.live_url).toEqual([{ label: "eminnt.ai", url: "https://eminnt.ai" }]);
    expect(draft.case_study_url).toEqual([{ label: "Dribbble", url: "https://dribbble.com/shots/1" }]);
    expect(draft.figma_files).toEqual([]);
    expect(notes.warnings.some((w) => w.includes("figma.com/invented"))).toBe(true);
  });

  it("derives the status from Notion's End Date", () => {
    const past = draftOf(buildDraft({ ...row, "End Date": { start: "2026-06-01" } }, extraction(), catalog, "", NOW));
    const future = draftOf(buildDraft({ ...row, "End Date": { start: "2027-01-01" } }, extraction(), catalog, "", NOW));
    const none = draftOf(buildDraft(row, extraction(), catalog, "", NOW));
    expect([past.draft.status, future.draft.status, none.draft.status]).toEqual(["delivered", "ongoing", "delivered"]);
    expect(none.notes.warnings.some((w) => w.includes("no End Date"))).toBe(true);
  });

  it("drops an end date before the start date and says so", () => {
    const { draft, notes } = draftOf(buildDraft({ ...row, "End Date": { start: "2025-01-01" } }, extraction(), catalog, "", NOW));
    expect(draft.delivery_date).toBeUndefined();
    expect(notes.conflicts).toHaveLength(1);
  });

  it("reads Notion's \"Mob App\" platform as a cross-platform app and says so", () => {
    const mobile = { ...row, "Platform/ Technology": ["Audit", " mob app "] };
    const unmatched = [{ field: "Product type", value: "Mob App" }];
    const { draft, notes } = draftOf(buildDraft(mobile, extraction({ product_types: [], unmatched }), catalog, "", NOW));
    expect(draft.product_types).toEqual(["cross_platform_app"]);
    expect(notes.unmatched).not.toContainEqual(unmatched[0]);
    expect(notes.warnings.some((warning) => warning.includes("cross-platform"))).toBe(true);
  });

  it("leaves a mobile type Claude already found alone", () => {
    const mobile = { ...row, "Platform/ Technology": ["Mob App"] };
    const { draft, notes } = draftOf(buildDraft(mobile, extraction({ product_types: ["mobile_app_ios"] }), catalog, "", NOW));
    expect(draft.product_types).toEqual(["mobile_app_ios"]);
    expect(notes.warnings.some((warning) => warning.includes("cross-platform"))).toBe(false);
  });

  it("reads Project Nature, defaulting to client", () => {
    expect(draftOf(buildDraft({ ...row, "Project Nature": "Internal" }, extraction(), catalog, "", NOW)).draft.project_nature).toBe("internal");
    expect(draftOf(buildDraft(row, extraction(), catalog, "", NOW)).draft.project_nature).toBe("client");
  });

  it("can't make a draft without a name, a product type or a summary", () => {
    expect(buildDraft({}, extraction(), catalog, "", NOW)).toMatchObject({ ok: false, error: "no_name" });
    expect(buildDraft(row, extraction({ product_types: ["spaceship"] }), catalog, "", NOW)).toMatchObject({ ok: false, error: "no_product_type" });
    expect(buildDraft(row, extraction({ summary: "  " }), catalog, "", NOW)).toMatchObject({ ok: false, error: "no_summary" });
  });
});

describe("isUseCase", () => {
  it("spots use cases by Type or by name", () => {
    expect(isUseCase({ Type: ["Usecase"] })).toBe(true);
    expect(isUseCase({ "Project Name": "Care Plan - Alula AI Usecase" })).toBe(true);
    expect(isUseCase({ "Project Name": "Omne - AI Use case for HRMS" })).toBe(true);
    expect(isUseCase({ "Project Name": "Volantio", Type: ["Project"] })).toBe(false);
  });
});

describe("slugForName", () => {
  it("avoids slugs reserved for routes", () => {
    expect(slugForName("New")).toBe("new-project");
    expect(slugForName("Fintua TBI ")).toBe("fintua-tbi");
  });
});
