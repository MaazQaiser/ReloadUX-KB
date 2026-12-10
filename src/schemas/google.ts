import { z } from "zod";
import { actorSchema, idSchema } from "./common";

// Spreadsheet ids are base64url-ish and long; a shorter value is a typo, not an id.
const SPREADSHEET_ID = /^[A-Za-z0-9_-]{20,200}$/;
// "/u/1/" appears when the browser is signed in to several Google accounts.
const SPREADSHEET_URL_ID = /\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,200})/;

export const spreadsheetIdSchema = z.string().regex(SPREADSHEET_ID, "must be a Google Sheets id");

/** Google's stable account id (the OpenID `sub`): digits only, up to 255 characters. */
const GOOGLE_ACCOUNT_ID = z.string().regex(/^\d{1,255}$/, "must be a Google account id");

/** What Google sends back to the callback; `error` replaces `code` when the admin cancels. */
export const googleCallbackQuerySchema = z.object({
  code: z.string().min(1).max(2000).optional(),
  state: z.string().min(1).max(200).optional(),
  error: z.string().max(100).optional(),
  // Echoed back by Google; space-separated. Not trusted: the token response says what was really granted.
  scope: z.string().max(2000).optional(),
});
export type GoogleCallbackQuery = z.infer<typeof googleCallbackQuerySchema>;

/** Google's token response (POST oauth2.googleapis.com/token). Only the fields the app keeps are checked. */
export const googleTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  // Seconds; Google gives 3599 today.
  expires_in: z.number().int().positive(),
  // Only on the first exchange (prompt=consent makes every connect a first one), never on a refresh.
  refresh_token: z.string().min(1).optional(),
  scope: z.string().min(1),
});
export type GoogleTokenResponse = z.infer<typeof googleTokenResponseSchema>;

/** Who the connected account is (openidconnect.googleapis.com/v1/userinfo). */
export const googleUserInfoSchema = z.object({
  sub: GOOGLE_ACCOUNT_ID,
  email: z.email().max(320),
  email_verified: z.boolean().optional(),
});
export type GoogleUserInfo = z.infer<typeof googleUserInfoSchema>;

/** A connected Google account, as the app shows it. Tokens never leave the server repository. */
export const googleConnectionSchema = z.object({
  id: idSchema,
  google_account_id: GOOGLE_ACCOUNT_ID,
  email: z.email().max(320),
  scope: z.string().min(1),
  connected_by: idSchema,
  connected_at: z.date(),
  /** The portfolio sheet chosen in Settings, and its title when it was saved. */
  spreadsheet_id: spreadsheetIdSchema.optional(),
  spreadsheet_title: z.string().max(500).optional(),
  created_at: z.date(),
  updated_at: z.date(),
  updated_by: actorSchema,
});
export type GoogleConnection = z.infer<typeof googleConnectionSchema>;


/** A spreadsheet id, or a Google Sheets link to one (what people copy from the address bar). */
export const spreadsheetRefSchema = z
  .string()
  .trim()
  .transform((value, context) => {
    const id = SPREADSHEET_ID.test(value) ? value : SPREADSHEET_URL_ID.exec(value)?.[1];
    if (!id) {
      context.addIssue({ code: "custom", message: "must be a Google Sheets id or link (docs.google.com/spreadsheets/d/<id>/...)" });
      return z.NEVER;
    }
    return id;
  });

const sheetCellSchema = z.object({
  formattedValue: z.string().optional(),
  // Set when the whole cell links somewhere, typed or with =HYPERLINK().
  hyperlink: z.string().optional(),
  // Links on part of the text ("see Here").
  textFormatRuns: z.array(z.object({ format: z.object({ link: z.object({ uri: z.string().optional() }).optional() }).optional() })).optional(),
});
export type SheetsApiCell = z.infer<typeof sheetCellSchema>;

const gridDataSchema = z.object({
  startRow: z.number().int().nonnegative().optional(),
  startColumn: z.number().int().nonnegative().optional(),
  rowData: z.array(z.object({ values: z.array(sheetCellSchema).optional() })).optional(),
});
export type SheetsApiGrid = z.infer<typeof gridDataSchema>;

/** spreadsheets.get with grid data, trimmed by `fields` to what the import reads. */
export const sheetsApiSpreadsheetSchema = z.object({
  properties: z.object({ title: z.string() }).optional(),
  sheets: z
    .array(z.object({ properties: z.object({ title: z.string() }), data: z.array(gridDataSchema).optional() }))
    .optional()
    .default([]),
});
export type SheetsApiSpreadsheet = z.infer<typeof sheetsApiSpreadsheetSchema>;
