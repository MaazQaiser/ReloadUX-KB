import { z } from "zod";
import { actorSchema, idSchema } from "./common";

const NOTION_ID = z.uuid();

/** What Notion sends back to the callback; `error` replaces `code` when the admin cancels. */
export const notionCallbackQuerySchema = z.object({
  code: z.string().min(1).max(1000).optional(),
  state: z.string().min(1).max(200).optional(),
  error: z.string().max(100).optional(),
});
export type NotionCallbackQuery = z.infer<typeof notionCallbackQuerySchema>;

/** Notion's token response (POST /v1/oauth/token). Only the fields the app keeps are checked. */
export const notionTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1).nullish(),
  bot_id: NOTION_ID,
  workspace_id: NOTION_ID,
  workspace_name: z.string().max(200).nullish(),
  // An emoji, or a URL to an image; shown only as text, never loaded.
  workspace_icon: z.string().max(2000).nullish(),
});
export type NotionTokenResponse = z.infer<typeof notionTokenResponseSchema>;

/** A connected Notion workspace, as the app shows it. Tokens never leave the server repository. */
export const notionConnectionSchema = z.object({
  id: idSchema,
  workspace_id: NOTION_ID,
  workspace_name: z.string().max(200).optional(),
  workspace_icon: z.string().max(2000).optional(),
  bot_id: NOTION_ID,
  connected_by: idSchema,
  created_at: z.date(),
  updated_at: z.date(),
  updated_by: actorSchema,
});
export type NotionConnection = z.infer<typeof notionConnectionSchema>;
