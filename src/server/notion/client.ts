import "server-only";
import { z } from "zod";
import { NOTION_API } from "./config";
import type { BlockNode } from "./markdown";
import { notionPropertySchema } from "./properties";

export class NotionApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "NotionApiError";
  }
}

/** A database row, as the import uses it. */
export const notionPageSchema = z.object({
  id: z.string().min(1),
  // Shown as a link on the review screen, so only https (never javascript: or data:).
  url: z.url({ protocol: /^https$/ }),
  last_edited_time: z.iso.datetime({ offset: true }),
  in_trash: z.boolean().optional(),
  properties: z.record(z.string(), notionPropertySchema),
});
export type NotionPage = z.infer<typeof notionPageSchema>;

const listSchema = <T extends z.ZodType>(item: T) =>
  z.object({ results: z.array(item), has_more: z.boolean(), next_cursor: z.string().nullable() });

const blockSchema = z.looseObject({ id: z.string(), type: z.string(), has_children: z.boolean() });
const errorBodySchema = z.object({ code: z.string().optional() }).loose();

export interface NotionClientOptions {
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export interface NotionClient {
  queryDataSource(dataSourceId: string): Promise<NotionPage[]>;
  /** The page's blocks as a tree, and whether the block limit cut it short. */
  pageBlocks(pageId: string): Promise<{ nodes: BlockNode[]; truncated: boolean }>;
}

const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createNotionClient(accessToken: string, options: NotionClientOptions = {}): NotionClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  let lastRequestAt = 0;

  async function request(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<unknown> {
    for (let attempt = 0; ; attempt++) {
      // Spaced out to stay under Notion's rate limit instead of leaning on 429s.
      const wait = lastRequestAt + NOTION_API.minIntervalMs - Date.now();
      if (wait > 0) await sleep(wait);
      lastRequestAt = Date.now();

      let response: Response;
      try {
        response = await fetchImpl(`${NOTION_API.baseUrl}${path}`, {
          method: init.method,
          headers: {
            authorization: `Bearer ${accessToken}`,
            "notion-version": NOTION_API.version,
            "content-type": "application/json",
          },
          body: init.body === undefined ? undefined : JSON.stringify(init.body),
          signal: AbortSignal.timeout(NOTION_API.timeoutMs),
        });
      } catch (error) {
        if (attempt >= NOTION_API.maxRetries) {
          throw new NotionApiError(`Notion request failed: ${error instanceof Error ? error.name : "unknown error"}`);
        }
        await sleep(500 * 2 ** attempt);
        continue;
      }
      if (response.ok) return response.json();

      const body = errorBodySchema.safeParse(await response.json().catch(() => null));
      const code = body.success ? body.data.code : undefined;
      if (!RETRYABLE.has(response.status) || attempt >= NOTION_API.maxRetries) {
        // Only the status and Notion's error code: bodies can quote page content.
        throw new NotionApiError(`Notion ${init.method} ${path.split("?")[0]} returned ${response.status}`, response.status, code);
      }
      const retryAfter = Number(response.headers.get("retry-after"));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 500 * 2 ** attempt);
    }
  }

  async function queryDataSource(dataSourceId: string): Promise<NotionPage[]> {
    const pages: NotionPage[] = [];
    let cursor: string | undefined;
    do {
      const body = { page_size: NOTION_API.pageSize, ...(cursor ? { start_cursor: cursor } : {}) };
      const list = listSchema(notionPageSchema).parse(await request(`/data_sources/${encodeURIComponent(dataSourceId)}/query`, { method: "POST", body }));
      pages.push(...list.results.filter((page) => !page.in_trash));
      cursor = list.has_more ? (list.next_cursor ?? undefined) : undefined;
    } while (cursor);
    return pages;
  }

  async function pageBlocks(pageId: string): Promise<{ nodes: BlockNode[]; truncated: boolean }> {
    let remaining: number = NOTION_API.maxBlocks;
    let truncated = false;

    async function children(blockId: string, depth: number): Promise<BlockNode[]> {
      const nodes: BlockNode[] = [];
      let cursor: string | undefined;
      do {
        const query = new URLSearchParams({ page_size: String(NOTION_API.pageSize), ...(cursor ? { start_cursor: cursor } : {}) });
        const list = listSchema(blockSchema).parse(await request(`/blocks/${encodeURIComponent(blockId)}/children?${query}`, { method: "GET" }));
        for (const block of list.results) {
          if (remaining <= 0) {
            truncated = true;
            return nodes;
          }
          remaining--;
          const deeper = block.has_children && depth < NOTION_API.maxBlockDepth;
          if (block.has_children && !deeper) truncated = true;
          nodes.push({ type: block.type, value: block[block.type], children: deeper ? await children(block.id, depth + 1) : [] });
        }
        cursor = list.has_more ? (list.next_cursor ?? undefined) : undefined;
      } while (cursor);
      return nodes;
    }

    const nodes = await children(pageId, 1);
    return { nodes, truncated };
  }

  return { queryDataSource, pageBlocks };
}
