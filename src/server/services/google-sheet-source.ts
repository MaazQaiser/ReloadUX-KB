import "server-only";
import { err, ok, type Result } from "@/lib/result";
import { createGoogleSheetsClient, GoogleSheetsError, type GoogleSheetsClientOptions } from "@/server/google/sheets-client";
import type { GoogleOAuthOptions } from "@/server/google/oauth";
import { loadGoogleBook } from "@/server/sheets/google-book";
import { SHEET_TABS } from "@/server/sheets/sheet-project";
import type { SheetBook } from "@/server/sheets/workbook";
import { getGoogleAccessToken, type GoogleTokenError } from "./google-connection";

const ACTOR = "system:sheet-import";

/** "not_found": no such spreadsheet. "no_access": it exists, but the connected account can't open it. */
export type GoogleSheetSourceError = GoogleTokenError | "not_found" | "no_access";

/**
 * The portfolio spreadsheet read from Google Sheets with the connected
 * account, ready for the import. Only the tabs the import uses are fetched.
 */
export async function openPortfolioSpreadsheet(
  spreadsheetId: string,
  options: GoogleOAuthOptions & GoogleSheetsClientOptions & { now?: () => Date } = {},
): Promise<Result<{ title?: string; book: SheetBook }, GoogleSheetSourceError>> {
  const token = await getGoogleAccessToken(ACTOR, options);
  if (!token.ok) return token;

  const client = createGoogleSheetsClient(token.value, options);
  try {
    return ok(await loadGoogleBook(client, spreadsheetId, [SHEET_TABS.portfolio.name, SHEET_TABS.form.name]));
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
