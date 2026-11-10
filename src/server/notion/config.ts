import "server-only";

/** Notion API settings and the import's limits, in one place (CLAUDE.md: limits come from config). */
export const NOTION_API = {
  baseUrl: "https://api.notion.com/v1",
  // developers.notion.com/reference/versioning; data sources need 2025-09-03 or later.
  version: "2026-03-11",
  timeoutMs: 20_000,
  /** Notion allows about 3 requests a second per connection. */
  minIntervalMs: 350,
  maxRetries: 4,
  pageSize: 100,
  /** How deep to follow nested blocks (toggles, columns, lists). */
  maxBlockDepth: 3,
  /** Blocks read per page; very long pages are cut and flagged. */
  maxBlocks: 400,
  /** Markdown handed to the extraction, about 7,500 tokens. */
  maxMarkdownChars: 30_000,
} as const;
