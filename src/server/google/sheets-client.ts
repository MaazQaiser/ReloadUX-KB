import "server-only";
import { sheetsApiSpreadsheetSchema, type SheetsApiSpreadsheet } from "@/schemas/google";
import { GOOGLE_API } from "./config";

export class GoogleSheetsError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "GoogleSheetsError";
  }
}

export interface GoogleSheetsClientOptions {
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export interface GoogleSheetsClient {
  /** The spreadsheet's title and its tabs' titles, without any cells. */
  tabTitles(spreadsheetId: string): Promise<{ title?: string; tabs: string[] }>;
  /** The cells of the named tabs: shown text and the links behind it. */
  tabs(spreadsheetId: string, titles: readonly string[]): Promise<SheetsApiSpreadsheet>;
}

const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Only what the import reads, so a large sheet doesn't come back with every format and note.
const GRID_FIELDS =
  "properties(title),sheets(properties(title),data(startRow,startColumn,rowData(values(formattedValue,hyperlink,textFormatRuns(format(link(uri)))))))";

/** A tab title as an A1 range: quoted, with quotes inside doubled ("Bob's tab" becomes 'Bob''s tab'). */
export function tabRange(title: string): string {
  return `'${title.replace(/'/g, "''")}'`;
}

export function createGoogleSheetsClient(accessToken: string, options: GoogleSheetsClientOptions = {}): GoogleSheetsClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? defaultSleep;

  async function get(spreadsheetId: string, query: URLSearchParams): Promise<unknown> {
    const url = `${GOOGLE_API.sheetsBaseUrl}/spreadsheets/${encodeURIComponent(spreadsheetId)}?${query}`;
    for (let attempt = 0; ; attempt++) {
      let response: Response;
      try {
        response = await fetchImpl(url, { headers: { authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(GOOGLE_API.timeoutMs) });
      } catch (error) {
        if (attempt >= GOOGLE_API.maxRetries) {
          throw new GoogleSheetsError(`Google Sheets request failed: ${error instanceof Error ? error.name : "unknown error"}`);
        }
        await sleep(500 * 2 ** attempt);
        continue;
      }
      if (response.ok) return response.json();
      if (!RETRYABLE.has(response.status) || attempt >= GOOGLE_API.maxRetries) {
        // Only the status: error bodies can quote cell contents.
        throw new GoogleSheetsError(`Google Sheets returned ${response.status}`, response.status);
      }
      const retryAfter = Number(response.headers.get("retry-after"));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 500 * 2 ** attempt);
    }
  }

  async function tabTitles(spreadsheetId: string) {
    const parsed = sheetsApiSpreadsheetSchema.safeParse(await get(spreadsheetId, new URLSearchParams({ fields: "properties(title),sheets(properties(title))" })));
    if (!parsed.success) throw new GoogleSheetsError("Google Sheets response had an unexpected shape");
    return { title: parsed.data.properties?.title, tabs: parsed.data.sheets.map((sheet) => sheet.properties.title) };
  }

  async function tabs(spreadsheetId: string, titles: readonly string[]) {
    const query = new URLSearchParams({ includeGridData: "true", fields: GRID_FIELDS });
    for (const title of titles) query.append("ranges", tabRange(title));
    const parsed = sheetsApiSpreadsheetSchema.safeParse(await get(spreadsheetId, query));
    if (!parsed.success) throw new GoogleSheetsError("Google Sheets response had an unexpected shape");
    return parsed.data;
  }

  return { tabTitles, tabs };
}
