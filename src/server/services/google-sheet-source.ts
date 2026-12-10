import "server-only";
import { err, ok, type Result } from "@/lib/result";
import { spreadsheetRefSchema, type GoogleConnection } from "@/schemas/google";
import type { User } from "@/schemas/user";
import { createGoogleSheetsClient, GoogleSheetsError, type GoogleSheetsClient, type GoogleSheetsClientOptions } from "@/server/google/sheets-client";
import type { GoogleOAuthOptions } from "@/server/google/oauth";
import { logger } from "@/server/logger";
import { findSavedGoogleSpreadsheet, setGoogleSpreadsheet } from "@/server/repositories/google-connections";
import { loadGoogleBook } from "@/server/sheets/google-book";
import { SHEET_TABS } from "@/server/sheets/sheet-project";
import type { SheetBook } from "@/server/sheets/workbook";
import { getGoogleAccessToken, type GoogleTokenError } from "./google-connection";

const ACTOR = "system:sheet-import";
const log = logger.child({ module: "google" });

type Options = GoogleOAuthOptions & GoogleSheetsClientOptions & { now?: () => Date };

/** "not_found": no such spreadsheet. "no_access": it exists, but the connected account can't open it. */
type SheetAccessError = "not_found" | "no_access" | "reconnect_needed";
/** "no_spreadsheet": no sheet was named and none is saved in Settings. */
export type GoogleSheetSourceError = GoogleTokenError | SheetAccessError | "no_spreadsheet";
/** "connection_not_found": the connection was disconnected meanwhile. "invalid_ref": not a Sheets id or link. */
export type SaveSpreadsheetError = "not_configured" | "connection_not_found" | "invalid_ref" | SheetAccessError;

/** Runs a Sheets call, turning Google's refusals into results the caller can explain. */
async function readSheets<T>(work: () => Promise<T>): Promise<Result<T, SheetAccessError>> {
  try {
    return ok(await work());
  } catch (error) {
    if (error instanceof GoogleSheetsError) {
      if (error.status === 404) return err("not_found");
      if (error.status === 403) return err("no_access");
      // The access token was refused even though it looked fresh: the grant was revoked in Google.
      if (error.status === 401) return err("reconnect_needed");
    }
    throw error;
  }
}

async function clientFor(actor: string, connectionId: string | undefined, options: Options): Promise<Result<GoogleSheetsClient, GoogleTokenError>> {
  const token = await getGoogleAccessToken(actor, { ...options, connectionId });
  return token.ok ? ok(createGoogleSheetsClient(token.value, options)) : token;
}

/**
 * The portfolio spreadsheet read from Google Sheets, ready for the import:
 * the one named, or else the one saved in Settings (read with the account it
 * was saved on). Only the tabs the import uses are fetched.
 */
export async function openPortfolioSpreadsheet(
  spreadsheetId?: string,
  options: Options = {},
): Promise<Result<{ spreadsheetId: string; title?: string; book: SheetBook }, GoogleSheetSourceError>> {
  const saved = spreadsheetId ? null : await findSavedGoogleSpreadsheet();
  const sheetId = spreadsheetId ?? saved?.spreadsheetId;
  if (!sheetId) return err("no_spreadsheet");

  const client = await clientFor(ACTOR, saved?.connectionId, options);
  if (!client.ok) return client;
  const loaded = await readSheets(() => loadGoogleBook(client.value, sheetId, [SHEET_TABS.portfolio.name, SHEET_TABS.form.name]));
  return loaded.ok ? ok({ spreadsheetId: sheetId, ...loaded.value }) : loaded;
}

/**
 * Saves the portfolio sheet for a connection, after checking that account can
 * open it, so a typo or a sheet nobody shared shows up here and not halfway
 * through an import. Keeps the title Google gives, for Settings to show.
 */
export async function saveGoogleSpreadsheet(
  admin: User,
  connectionId: string,
  rawRef: string,
  options: Options = {},
): Promise<Result<GoogleConnection, SaveSpreadsheetError>> {
  const ref = spreadsheetRefSchema.safeParse(rawRef);
  if (!ref.success) return err("invalid_ref");

  const client = await clientFor(admin.id, connectionId, options);
  if (!client.ok) return err(client.error === "not_connected" ? "connection_not_found" : client.error);
  const opened = await readSheets(() => client.value.tabTitles(ref.data));
  if (!opened.ok) return opened;

  const saved = await setGoogleSpreadsheet(connectionId, { spreadsheet_id: ref.data, spreadsheet_title: opened.value.title?.trim() || "Untitled spreadsheet" }, admin.id);
  if (!saved) return err("connection_not_found");
  log.info("google spreadsheet saved", { userId: admin.id, connectionId });
  return ok(saved);
}

/** Forgets the saved sheet; the import then needs one named again. */
export async function clearGoogleSpreadsheet(admin: User, connectionId: string): Promise<Result<GoogleConnection, "connection_not_found">> {
  const saved = await setGoogleSpreadsheet(connectionId, null, admin.id);
  if (!saved) return err("connection_not_found");
  log.info("google spreadsheet cleared", { userId: admin.id, connectionId });
  return ok(saved);
}
