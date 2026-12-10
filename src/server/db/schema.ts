import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  vector,
} from "drizzle-orm/pg-core";

/**
 * Every table the app uses. Change it here, then `pnpm db:generate` writes a
 * migration and `pnpm db:migrate` applies it (CLAUDE.md: indexes in code).
 * Ids are the app's 24-character hex strings, so ids look the same everywhere.
 * Zod schemas stay the source of types; repositories validate rows into them.
 */

// Mirrors AI_CONFIG.voyage.dimensions (this file is also read by drizzle-kit, outside the app).
export const EMBEDDING_DIMENSIONS = 1024;

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const id = () => text("id").primaryKey();
const timestamps = {
  updated_by: text("updated_by").notNull(),
  updated_at: timestamp("updated_at", { withTimezone: true }).notNull(),
};
const tagList = (name: string) => text(name).array().notNull().default(sql`'{}'::text[]`);
const links = (name: string) => jsonb(name).$type<{ label: string; url: string }[]>().notNull().default([]);

export const people = pgTable(
  "people",
  {
    id: id(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    email: text("email"),
    roles: text("roles").array().notNull(),
    active: boolean("active").notNull().default(true),
    ...timestamps,
    deleted_at: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [uniqueIndex("people_slug_unique").on(table.slug)],
);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    client_name: text("client_name"),
    industry: text("industry").notNull(),
    country: text("country"),
    status: text("status").notNull(),
    project_nature: text("project_nature").notNull().default("client"),
    nda: boolean("nda").notNull().default(false),
    product_types: tagList("product_types"),
    services: tagList("services"),
    ai_features: tagList("ai_features"),
    flows: tagList("flows"),
    business_model: tagList("business_model"),
    personas: tagList("personas"),
    lead_designer: text("lead_designer")
      .notNull()
      .references(() => people.id),
    account_manager: text("account_manager").references(() => people.id),
    delivered_to: jsonb("delivered_to").$type<{ name: string; role?: string }>(),
    start_date: timestamp("start_date", { withTimezone: true }),
    delivery_date: timestamp("delivery_date", { withTimezone: true }),
    duration_weeks: doublePrecision("duration_weeks"),
    milestones: jsonb("milestones").$type<{ name: string; date: string }[]>().notNull().default([]),
    figma_files: links("figma_files"),
    prototype_url: links("prototype_url"),
    live_url: links("live_url"),
    case_study_url: links("case_study_url"),
    drive_folder: links("drive_folder"),
    // The project's screenshots in gallery order, kept in step with the visuals table.
    visuals: text("visuals").array().notNull().default(sql`'{}'::text[]`),
    summary: text("summary").notNull(),
    challenge: text("challenge"),
    what_we_did: text("what_we_did"),
    outcomes: text("outcomes"),
    testimonial: text("testimonial"),
    metrics: jsonb("metrics").$type<{ label: string; value: string }[]>().notNull().default([]),
    public_summary: text("public_summary"),
    search_text: text("search_text"),
    // Keyword search: names weigh most, then the client, then everything search_text covers.
    search_document: tsvector("search_document").generatedAlwaysAs(
      sql`setweight(to_tsvector('english', coalesce(name, '')), 'A') || setweight(to_tsvector('english', coalesce(client_name, '')), 'B') || setweight(to_tsvector('english', coalesce(search_text, '')), 'D')`,
    ),
    review_status: text("review_status").notNull(),
    // mock = seeded/demo; notion = imported from a connected Notion workspace (Ask source pill).
    source: text("source").notNull().default("mock"),
    // Notion page id when source is notion; unique so re-imports match the same row.
    notion_page_id: text("notion_page_id"),
    ...timestamps,
    deleted_at: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("projects_slug_unique").on(table.slug),
    uniqueIndex("projects_notion_page_unique").on(table.notion_page_id),
    index("projects_search_document").using("gin", table.search_document),
    index("projects_product_types").using("gin", table.product_types),
    index("projects_ai_features").using("gin", table.ai_features),
    index("projects_flows").using("gin", table.flows),
    index("projects_business_model").using("gin", table.business_model),
    index("projects_source").on(table.source),
  ],
);

/** A project's other designers, in the order the form lists them. */
export const projectDesigners = pgTable(
  "project_designers",
  {
    project_id: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    person_id: text("person_id")
      .notNull()
      .references(() => people.id),
    position: integer("position").notNull(),
  },
  (table) => [primaryKey({ columns: [table.project_id, table.person_id] }), index("project_designers_person").on(table.person_id)],
);

/** A project's team beyond its designers: one row per person per role, in the order the form lists them. */
export const projectTeam = pgTable(
  "project_team",
  {
    project_id: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    person_id: text("person_id")
      .notNull()
      .references(() => people.id),
    role: text("role").notNull(),
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.project_id, table.person_id, table.role] }),
    index("project_team_person").on(table.person_id),
  ],
);

export const users = pgTable(
  "users",
  {
    id: id(),
    firebase_uid: text("firebase_uid").notNull(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: text("role").notNull(),
    photo_url: text("photo_url"),
    designation: text("designation"),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
    last_sign_in_at: timestamp("last_sign_in_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email), uniqueIndex("users_firebase_uid_unique").on(table.firebase_uid)],
);

export const visuals = pgTable(
  "visuals",
  {
    id: id(),
    project_id: text("project_id")
      .notNull()
      .references(() => projects.id),
    image_key: text("image_key").notNull(),
    source: text("source").notNull(),
    order: integer("order").notNull(),
    is_cover: boolean("is_cover").notNull().default(false),
    caption: text("caption"),
    flow: text("flow"),
    figma_link: text("figma_link"),
    created_by: text("created_by").notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
    ...timestamps,
    deleted_at: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("visuals_project_order").on(table.project_id, table.order)],
);

/** A saved Ask conversation, private to the person who asked (SPEC decisions log, 2026-11-10). Kept until they delete it. */
export const chats = pgTable(
  "chats",
  {
    id: id(),
    user_id: text("user_id").notNull(),
    title: text("title").notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
    // When it was last asked in, for "Recent chats"; renaming changes updated_at but not this.
    last_turn_at: timestamp("last_turn_at", { withTimezone: true }).notNull(),
    ...timestamps,
    deleted_at: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [index("chats_user_last_turn").on(table.user_id, table.last_turn_at)],
);

export const conversations = pgTable(
  "conversations",
  {
    id: id(),
    turn_id: text("turn_id").notNull(),
    user_id: text("user_id").notNull(),
    question: text("question").notNull(),
    verdict: text("verdict"),
    project_slugs: text("project_slugs").array().notNull(),
    tools_called: text("tools_called").array().notNull(),
    latency_ms: integer("latency_ms").notNull(),
    input_tokens: integer("input_tokens"),
    output_tokens: integer("output_tokens"),
    preview: boolean("preview").notNull(),
    // reason: a FEEDBACK_REASON key, chosen with a thumbs down.
    feedback: jsonb("feedback").$type<{ rating: "up" | "down"; reason?: string; note?: string; at: string }>(),
    // The saved chat this turn belongs to; empty for turns from before chats were kept, and for guided tours.
    chat_id: text("chat_id").references(() => chats.id),
    // What the person saw (verdict, cards, blocks, text), so a saved chat reopens as it was. Validated by Zod on read.
    answer: jsonb("answer").$type<Record<string, unknown>>(),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex("conversations_turn_id_unique").on(table.turn_id),
    index("conversations_created_at").on(table.created_at),
    // Each person's recent turns: saved-answer lookups and history.
    index("conversations_user_created").on(table.user_id, table.created_at),
    index("conversations_chat_created").on(table.chat_id, table.created_at),
  ],
);

// One row per question let through, written before any work starts, so the
// per-user Ask limit holds under parallel or abandoned requests. Rows older
// than a day are pruned as new ones are written.
export const askReservations = pgTable(
  "ask_reservations",
  {
    id: id(),
    user_id: text("user_id").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull(),
  },
  (table) => [index("ask_reservations_user_at").on(table.user_id, table.at)],
);

export const knowledgeGaps = pgTable(
  "knowledge_gaps",
  {
    id: id(),
    question: text("question").notNull(),
    reason: text("reason").notNull(),
    note: text("note"),
    turn_id: text("turn_id"),
    user_id: text("user_id").notNull(),
    status: text("status").notNull(),
    resolution: jsonb("resolution").$type<{ type: string; note?: string; by: string; at: string }>(),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("knowledge_gaps_status_created").on(table.status, table.created_at)],
);

export const verifiedAnswers = pgTable("verified_answers", {
  id: id(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  project_slugs: text("project_slugs").array().notNull(),
  created_by: text("created_by").notNull(),
  created_at: timestamp("created_at", { withTimezone: true }).notNull(),
  ...timestamps,
  deleted_at: timestamp("deleted_at", { withTimezone: true }),
});

export const tagValues = pgTable(
  "tag_values",
  {
    id: id(),
    list: text("list").notNull(),
    key: text("key").notNull(),
    label: text("label").notNull(),
    created_by: text("created_by").notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [uniqueIndex("tag_values_list_key_unique").on(table.list, table.key)],
);

/** Search chunks: a project's profile and story, each with its Voyage embedding (SPEC decisions log). */
export const projectChunks = pgTable(
  "project_chunks",
  {
    id: id(),
    project_id: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    field: text("field").notNull(),
    ordinal: integer("ordinal").notNull(),
    text: text("text").notNull(),
    hash: text("hash").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("project_chunks_project_field").on(table.project_id, table.field, table.ordinal),
    index("project_chunks_embedding").using("hnsw", table.embedding.op("vector_cosine_ops")),
  ],
);

/**
 * Notion workspaces an admin connected with OAuth, one row per workspace.
 * Tokens are encrypted by server/crypto/secret-box before they reach this table,
 * and cleared when the workspace is disconnected (the row stays, soft-deleted).
 */
export const notionConnections = pgTable(
  "notion_connections",
  {
    id: id(),
    workspace_id: text("workspace_id").notNull(),
    workspace_name: text("workspace_name"),
    workspace_icon: text("workspace_icon"),
    bot_id: text("bot_id").notNull(),
    access_token_encrypted: text("access_token_encrypted"),
    refresh_token_encrypted: text("refresh_token_encrypted"),
    connected_by: text("connected_by")
      .notNull()
      .references(() => users.id),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
    deleted_at: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [uniqueIndex("notion_connections_workspace_unique").on(table.workspace_id)],
);

/**
 * Staging for the Notion import (SPEC migration step 2): one row per Notion
 * page, kept as Notion had it, plus what the extraction made of it. Re-runs
 * match on notion_page_id and skip pages Notion hasn't changed since.
 */
export const notionImportItems = pgTable(
  "notion_import_items",
  {
    id: id(),
    notion_page_id: text("notion_page_id").notNull(),
    notion_url: text("notion_url").notNull(),
    title: text("title").notNull(),
    // Notion properties flattened to plain values: strings, string lists or date ranges.
    properties: jsonb("properties").$type<Record<string, unknown>>().notNull(),
    content_markdown: text("content_markdown").notNull(),
    content_truncated: boolean("content_truncated").notNull().default(false),
    notion_last_edited_at: timestamp("notion_last_edited_at", { withTimezone: true }).notNull(),
    // pending | imported | failed | skipped
    status: text("status").notNull(),
    // Why it failed or was skipped, in words an editor can act on.
    reason: text("reason"),
    // Field sources, unmatched values, conflicts and warnings from the extraction.
    notes: jsonb("notes").$type<Record<string, unknown>>(),
    project_id: text("project_id").references(() => projects.id),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("notion_import_items_page_unique").on(table.notion_page_id), index("notion_import_items_project").on(table.project_id)],
);

/**
 * Google accounts an admin connected with OAuth so the import can read the
 * portfolio spreadsheet, one row per Google account. Like notion_connections:
 * tokens are sealed by server/crypto/secret-box, and cleared on disconnect
 * (the row stays, soft-deleted). Google access tokens last about an hour, so
 * the expiry is kept to know when to refresh.
 */
export const googleConnections = pgTable(
  "google_connections",
  {
    id: id(),
    google_account_id: text("google_account_id").notNull(),
    email: text("email").notNull(),
    scope: text("scope").notNull(),
    access_token_encrypted: text("access_token_encrypted"),
    access_token_expires_at: timestamp("access_token_expires_at", { withTimezone: true }),
    refresh_token_encrypted: text("refresh_token_encrypted"),
    connected_by: text("connected_by")
      .notNull()
      .references(() => users.id),
    // When an admin last connected it; updated_at also moves when the import refreshes the access token.
    connected_at: timestamp("connected_at", { withTimezone: true }).notNull(),
    // The portfolio sheet the import reads with this account, chosen in Settings; its title as Google gave it when saved.
    spreadsheet_id: text("spreadsheet_id"),
    spreadsheet_title: text("spreadsheet_title"),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
    deleted_at: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [uniqueIndex("google_connections_account_unique").on(table.google_account_id)],
);

/**
 * Each real (not preview) run of the sheet import, from Settings or the CLI:
 * who started it, how it ended and its counts, so Settings can show "last
 * synced". The partial unique index lets only one run be "running" at a time.
 */
export const sheetImportRuns = pgTable(
  "sheet_import_runs",
  {
    id: id(),
    spreadsheet_id: text("spreadsheet_id"),
    // A user id, or system:<name> for the CLI.
    started_by: text("started_by").notNull(),
    started_at: timestamp("started_at", { withTimezone: true }).notNull(),
    finished_at: timestamp("finished_at", { withTimezone: true }),
    // running | succeeded | failed
    status: text("status").notNull(),
    summary: jsonb("summary").$type<Record<string, unknown>>(),
    error: text("error"),
    // Rows done so far while running, so any tab (not just the one that started it) can show the bar.
    progress: jsonb("progress").$type<Record<string, unknown>>(),
  },
  (table) => [
    index("sheet_import_runs_started").on(table.started_at),
    uniqueIndex("sheet_import_runs_one_running").on(table.status).where(sql`${table.status} = 'running'`),
  ],
);

/**
 * What an editor decided for a sheet row whose name didn't match a project
 * exactly: an existing project's slug, "new" or "skip". Kept so every sync
 * remembers it; the CLI's decisions file can still override.
 */
export const sheetMatchDecisions = pgTable(
  "sheet_match_decisions",
  {
    id: id(),
    sheet_name: text("sheet_name").notNull(),
    choice: text("choice").notNull(),
    created_at: timestamp("created_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("sheet_match_decisions_name_unique").on(table.sheet_name)],
);
