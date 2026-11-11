import type Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/server/db/client";
import { notionImportItems, people } from "@/server/db/schema";
import type { Extraction } from "@/server/ai/project-extractor";
import { createLogger } from "@/server/logger";
import type { NotionClient, NotionPage } from "@/server/notion/client";
import { approveProjectById, findProjectBySlug } from "@/server/repositories/projects";
import { runNotionImport, type NotionImportOptions } from "@/server/services/notion-import";
import { resetDatabase } from "./database";

const log = createLogger({ level: "error", write: () => undefined });
const NOW = () => new Date("2026-11-10T00:00:00Z");

const title = (text: string) => ({ type: "title", title: [{ plain_text: text, href: null }] });
const leads = (...names: string[]) => ({ type: "people", people: names.map((name) => ({ object: "user", name })) });
const multi = (...names: string[]) => ({ type: "multi_select", multi_select: names.map((name) => ({ name })) });
const date = (start: string) => ({ type: "date", date: { start, end: null } });

function page(id: string, name: string, extra: Record<string, unknown> = {}, edited = "2026-11-01T10:00:00.000Z"): NotionPage {
  return { id, url: `https://www.notion.so/${id}`, last_edited_time: edited, properties: { "Project Name": title(name), ...extra } };
}

const extraction = (overrides: Partial<Extraction> = {}): Extraction => ({
  client_name: "Comet Inc",
  country: null,
  industry: "saas",
  product_types: ["web_app"],
  services: ["ux_ui_design"],
  ai_features: [],
  flows: ["onboarding", "space_travel"],
  business_model: ["b2b"],
  personas: [],
  summary: "A SaaS web app we designed end to end.",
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

function fakeNotion(pages: NotionPage[]): NotionClient {
  return {
    queryDataSource: vi.fn(async () => pages),
    pageBlocks: vi.fn(async () => ({ nodes: [{ type: "paragraph", value: { rich_text: [{ plain_text: "Page body", href: null }] }, children: [] }], truncated: false })),
  };
}

function fakeClaude(reply: (call: number) => Extraction | "refuse") {
  let calls = 0;
  const create = vi.fn(async () => {
    const answer = reply(calls++);
    if (answer === "refuse") return { model: "claude-opus-5-5", stop_reason: "refusal", stop_details: { category: null }, content: [] };
    return { model: "claude-opus-5-5", stop_reason: "end_turn", stop_details: null, content: [{ type: "text", text: JSON.stringify(answer) }] };
  });
  return { client: { beta: { messages: { create } } } as unknown as Anthropic, create };
}

async function run(pages: NotionPage[], claude = fakeClaude(() => extraction()), extra: Partial<NotionImportOptions> = {}) {
  const result = await runNotionImport({ dataSourceId: "ds-1", limit: 20, dryRun: false, log, notion: fakeNotion(pages), claude: claude.client, now: NOW, ...extra });
  if (!result.ok) throw new Error(`import failed: ${result.error}`);
  return result.value;
}

async function item(notionPageId: string) {
  const [row] = await (await getDb()).select().from(notionImportItems).where(eq(notionImportItems.notion_page_id, notionPageId));
  return row;
}

beforeEach(async () => {
  await resetDatabase();
});

describe("runNotionImport", () => {
  it("saves a draft with the Notion lead as a new person, NDA on, and notes for the editor", async () => {
    const report = await run([page("p1", "Comet", { Lead: leads("Sahar Khan", "Omar Ali"), "Start Date": date("2026-01-05") })]);

    expect(report.items).toEqual([{ title: "Comet", status: "imported", slug: "comet" }]);
    const draft = await findProjectBySlug("comet", { includeDrafts: true });
    expect(draft).toMatchObject({ review_status: "draft", nda: true, industry: "saas", flows: ["onboarding"], updated_by: "system:notion-import" });
    const created = await (await getDb()).select().from(people);
    expect(created.map((p) => p.name).sort()).toEqual(["Omar Ali", "Sahar Khan"]);
    expect(draft?.lead_designer).toBe(created.find((p) => p.name === "Sahar Khan")?.id);
    expect(draft?.designers).toEqual([created.find((p) => p.name === "Omar Ali")?.id]);

    const staged = await item("p1");
    expect(staged).toMatchObject({ status: "imported", project_id: draft?.id, content_markdown: "Page body" });
    expect(staged?.notes).toMatchObject({ unmatched: [{ field: "flows", value: "space_travel" }], promptVersion: "notion-extract-v1" });
  });

  it("skips use cases, takes the most complete rows first and respects the limit", async () => {
    const sparse = page("p1", "Sparse");
    const full = page("p2", "Full", { Lead: leads("Sahar Khan"), Industry: multi("SaaS"), "Start Date": date("2026-01-05") });
    const useCase = page("p3", "Care Plan - Alula AI Usecase", { Industry: multi("Health Care"), Lead: leads("Sahar Khan") });

    const report = await run([sparse, full, useCase], undefined, { limit: 1 });

    expect(report).toMatchObject({ rows: 3, useCasesSkipped: 1, selected: 1 });
    expect(report.items.map((i) => i.title)).toEqual(["Full"]);
  });

  it("gives a row without a Lead an inactive placeholder lead and says so", async () => {
    await run([page("p1", "Comet")]);
    const [placeholder] = await (await getDb()).select().from(people);
    expect(placeholder).toMatchObject({ name: "Unassigned (Notion import)", active: false });
    expect((await item("p1"))?.notes).toMatchObject({ warnings: expect.arrayContaining(["Notion has no Lead for this project; pick the lead designer."]) });
  });

  it("skips pages Notion hasn't changed on a re-run, without calling Claude", async () => {
    const pages = [page("p1", "Comet", { Lead: leads("Sahar Khan") })];
    await run(pages);
    const claude = fakeClaude(() => extraction());

    const report = await run(pages, claude);

    expect(report.items).toEqual([{ title: "Comet", status: "unchanged" }]);
    expect(claude.create).not.toHaveBeenCalled();
  });

  it("re-reads unchanged pages when asked to refresh", async () => {
    const pages = [page("p1", "Comet", { Lead: leads("Sahar Khan") })];
    await run(pages);

    const report = await run(pages, fakeClaude(() => extraction({ summary: "Refreshed." })), { refresh: true });

    expect(report.items).toEqual([{ title: "Comet", status: "imported", slug: "comet" }]);
    expect((await findProjectBySlug("comet", { includeDrafts: true }))?.summary).toBe("Refreshed.");
  });

  it("updates its own draft when the page changes, but never a reviewed one", async () => {
    await run([page("p1", "Comet", { Lead: leads("Sahar Khan") })]);
    await run([page("p1", "Comet", { Lead: leads("Sahar Khan") }, "2026-11-02T10:00:00.000Z")], fakeClaude(() => extraction({ summary: "Updated summary." })));
    const draft = await findProjectBySlug("comet", { includeDrafts: true });
    expect(draft?.summary).toBe("Updated summary.");

    await approveProjectById(draft?.id ?? "", "system:test");
    const report = await run([page("p1", "Comet", { Lead: leads("Sahar Khan") }, "2026-11-03T10:00:00.000Z")], fakeClaude(() => extraction({ summary: "Should not land." })));

    expect(report.items[0]).toMatchObject({ status: "skipped", reason: expect.stringContaining("already reviewed") });
    expect((await findProjectBySlug("comet"))?.summary).toBe("Updated summary.");
  });

  it("never writes over a project that didn't come from the page", async () => {
    await run([page("p0", "Comet", { Lead: leads("Sahar Khan") })]);
    const report = await run([page("p9", "Comet", { Lead: leads("Omar Ali") })]);

    expect(report.items[0]).toMatchObject({ status: "skipped", reason: expect.stringContaining('slug "comet" already exists') });
    expect((await item("p9"))?.project_id).toBeNull();
  });

  it("takes only the first of two rows with the same name in one run", async () => {
    const report = await run([page("p1", "Comet", { Lead: leads("Sahar Khan"), Industry: multi("SaaS") }), page("p2", "Comet")]);
    expect(report.items).toEqual([
      { title: "Comet", status: "imported", slug: "comet" },
      { title: "Comet", status: "skipped", reason: expect.stringContaining("same name") },
    ]);
    expect(await item("p2")).toBeUndefined();
  });

  it("doesn't send a skipped page to Claude again until Notion changes it", async () => {
    await run([page("p0", "Comet", { Lead: leads("Sahar Khan") })]);
    await run([page("p9", "Comet")]);
    const claude = fakeClaude(() => extraction());

    const report = await run([page("p9", "Comet")], claude);

    expect(report.items).toEqual([{ title: "Comet", status: "unchanged" }]);
    expect(claude.create).not.toHaveBeenCalled();
  });

  it("records a page Claude can't read and carries on with the rest", async () => {
    const claude = fakeClaude((call) => (call === 0 ? "refuse" : extraction()));
    const report = await run([page("p1", "First", { Lead: leads("Sahar Khan"), Industry: multi("SaaS") }), page("p2", "Second")], claude);

    expect(report.items.map((i) => i.status).sort()).toEqual(["failed", "imported"]);
    const failed = report.items.find((i) => i.status === "failed");
    expect(failed?.reason).toContain("refused");
    expect((await item("p1"))?.status).toBe("failed");
  });

  it("fails a page it can't tell the product type of, without saving a draft", async () => {
    const report = await run([page("p1", "Comet")], fakeClaude(() => extraction({ product_types: [] })));
    expect(report.items[0]).toMatchObject({ status: "failed", reason: expect.stringContaining("product type") });
    expect(await findProjectBySlug("comet", { includeDrafts: true })).toBeNull();
  });

  it("only reports on a dry run: no Claude, no writes", async () => {
    const claude = fakeClaude(() => extraction());
    const report = await run([page("p1", "Comet")], claude, { dryRun: true });

    expect(report.items).toEqual([{ title: "Comet", status: "would_import", slug: "comet" }]);
    expect(claude.create).not.toHaveBeenCalled();
    expect(await item("p1")).toBeUndefined();
  });
});
