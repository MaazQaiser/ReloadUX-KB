import { describe, expect, it, vi } from "vitest";
import { createNotionClient, NotionApiError } from "./client";
import { NOTION_API } from "./config";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
const page = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  url: `https://www.notion.so/${id}`,
  last_edited_time: "2026-11-01T10:00:00.000Z",
  properties: { "Project Name": { type: "title", title: [{ plain_text: id, href: null }] } },
  ...extra,
});
const block = (id: string, type: string, hasChildren = false) => ({ id, type, has_children: hasChildren, [type]: { rich_text: [{ plain_text: id, href: null }] } });
const list = (results: unknown[], next: string | null = null) => ({ results, has_more: next !== null, next_cursor: next });
const noSleep = vi.fn(async () => undefined);

describe("queryDataSource", () => {
  it("follows cursors, sends the token and version, and drops trashed rows", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json(list([page("a"), page("b", { in_trash: true })], "cursor-2")))
      .mockResolvedValueOnce(json(list([page("c")])));
    const client = createNotionClient("ntn_token", { fetchImpl, sleep: noSleep });

    const pages = await client.queryDataSource("ds-1");

    expect(pages.map((p) => p.id)).toEqual(["a", "c"]);
    const [url, init] = fetchImpl.mock.calls[1] ?? [];
    expect(url).toBe(`${NOTION_API.baseUrl}/data_sources/ds-1/query`);
    expect(JSON.parse(String(init?.body))).toEqual({ page_size: NOTION_API.pageSize, start_cursor: "cursor-2" });
    const headers = new Headers(init?.headers);
    expect(headers.get("authorization")).toBe("Bearer ntn_token");
    expect(headers.get("notion-version")).toBe(NOTION_API.version);
  });

  it("waits out a rate limit using Retry-After, then carries on", async () => {
    const sleep = vi.fn(async () => undefined);
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ code: "rate_limited" }, 429, { "retry-after": "2" }))
      .mockResolvedValueOnce(json(list([page("a")])));

    const pages = await createNotionClient("t", { fetchImpl, sleep }).queryDataSource("ds-1");

    expect(pages).toHaveLength(1);
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it("gives up at once on errors that retrying won't fix, keeping Notion's code but not the body", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(json({ code: "object_not_found", message: "secret page title" }, 404));
    const failure = createNotionClient("t", { fetchImpl, sleep: noSleep }).queryDataSource("ds-1");
    await expect(failure).rejects.toMatchObject({ status: 404, code: "object_not_found" });
    await expect(failure).rejects.not.toThrow(/secret/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("stops retrying after the configured attempts", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async () => json({}, 503));
    await expect(createNotionClient("t", { fetchImpl, sleep: noSleep }).queryDataSource("ds-1")).rejects.toThrow(NotionApiError);
    expect(fetchImpl).toHaveBeenCalledTimes(NOTION_API.maxRetries + 1);
  });

  it("refuses page URLs that aren't https", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(json(list([page("a", { url: "javascript:alert(1)" })])));
    await expect(createNotionClient("t", { fetchImpl, sleep: noSleep }).queryDataSource("ds-1")).rejects.toThrow();
  });

  it("refuses a response that isn't a list of pages", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(json({ results: "nope" }));
    await expect(createNotionClient("t", { fetchImpl, sleep: noSleep }).queryDataSource("ds-1")).rejects.toThrow();
  });
});

describe("pageBlocks", () => {
  it("builds the block tree, following children", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async (url) => {
      const path = String(url);
      if (path.includes("/blocks/page-1/")) return json(list([block("intro", "paragraph"), block("toggle-1", "toggle", true)]));
      if (path.includes("/blocks/toggle-1/")) return json(list([block("inside", "paragraph")]));
      return json({}, 404);
    });

    const { nodes, truncated } = await createNotionClient("t", { fetchImpl, sleep: noSleep }).pageBlocks("page-1");

    expect(truncated).toBe(false);
    expect(nodes.map((n) => n.type)).toEqual(["paragraph", "toggle"]);
    expect(nodes[1]?.children.map((n) => n.value)).toEqual([{ rich_text: [{ plain_text: "inside", href: null }] }]);
  });

  it("flags pages cut short by the block limit", async () => {
    const many = Array.from({ length: NOTION_API.pageSize }, (_, i) => block(`b${i}`, "paragraph"));
    const fetchImpl = vi.fn<typeof fetch>(async () => json(list(many, "more")));

    const { nodes, truncated } = await createNotionClient("t", { fetchImpl, sleep: noSleep }).pageBlocks("page-1");

    expect(truncated).toBe(true);
    expect(nodes).toHaveLength(NOTION_API.maxBlocks);
  });
});
