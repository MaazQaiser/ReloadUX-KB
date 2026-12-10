import "server-only";
import ExcelJS from "exceljs";

/** A cell reduced to what the import needs: its shown text and any links behind it. */
export interface SheetCell {
  text: string;
  urls: string[];
}

/** One row of a tab, keyed by its header text (trimmed, single-spaced). */
export interface SheetRecord {
  tab: string;
  row: number;
  cells: Record<string, SheetCell>;
}

const URL_IN_TEXT = /https?:\/\/[^\s<>"')\]]+/g;

export function normalizeHeader(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function plain(value: unknown): SheetCell {
  if (value === null || value === undefined) return { text: "", urls: [] };
  if (value instanceof Date) return { text: value.toISOString().slice(0, 10), urls: [] };
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return { text: String(value), urls: [] };
  if (typeof value !== "object") return { text: "", urls: [] };
  // Hyperlink cells: "Here" with the real link behind it, which a CSV export drops.
  if ("hyperlink" in value && typeof value.hyperlink === "string") {
    const text = "text" in value ? plain(value.text).text : "";
    return { text, urls: [value.hyperlink] };
  }
  if ("richText" in value && Array.isArray(value.richText)) {
    return {
      text: value.richText.map((run: unknown) => (run && typeof run === "object" && "text" in run ? String(run.text) : "")).join(""),
      urls: [],
    };
  }
  // Formulas, shared or not: the value Sheets last computed.
  if ("result" in value) return plain(value.result);
  return { text: "", urls: [] };
}

/** A cell from its shown text and the links behind it, with links typed into the text found too. */
export function cellOf(text: string, urls: readonly string[]): SheetCell {
  const typed = text.match(URL_IN_TEXT) ?? [];
  return {
    text: text.trim(),
    urls: [...new Set([...urls, ...typed].map((url) => url.trim()))],
  };
}

/** A cell's text and links, with links typed into the text found too. */
export function readCell(value: unknown): SheetCell {
  const cell = plain(value);
  return cellOf(cell.text, cell.urls);
}

/** One row of a tab: its 1-based row number and its cells by 0-based column, gaps left empty. */
export interface GridRow {
  number: number;
  cells: (SheetCell | undefined)[];
}

/**
 * Every row under the header row that has any text, keyed by header. Columns
 * without a header are left out. Shared by the .xlsx and Google Sheets readers,
 * so both sources become the same records.
 */
export function recordsFromRows(tab: string, rows: readonly GridRow[], headerRow: number): SheetRecord[] {
  const headers = new Map<number, string>();
  rows
    .find((row) => row.number === headerRow)
    ?.cells.forEach((cell, column) => {
      const header = normalizeHeader(cell?.text ?? "");
      if (header) headers.set(column, header);
    });

  const records: SheetRecord[] = [];
  for (const row of rows) {
    if (row.number <= headerRow) continue;
    const cells: Record<string, SheetCell> = {};
    for (const [column, header] of headers) {
      const cell = row.cells[column];
      if (cell && (cell.text || cell.urls.length > 0)) cells[header] = cell;
    }
    if (Object.keys(cells).length > 0) records.push({ tab, row: row.number, cells });
  }
  return records;
}

export function readTab(sheet: ExcelJS.Worksheet, headerRow: number): SheetRecord[] {
  const rows: GridRow[] = [];
  sheet.eachRow({ includeEmpty: false }, (row, number) => {
    const cells: SheetCell[] = [];
    row.eachCell({ includeEmpty: false }, (cell, column) => {
      cells[column - 1] = readCell(cell.value);
    });
    rows.push({ number, cells });
  });
  return recordsFromRows(sheet.name, rows, headerRow);
}

/** The import's view of a spreadsheet, whether it came from an .xlsx file or from Google Sheets. */
export interface SheetBook {
  /** The records of the tab with this name (stray spaces ignored), or undefined when there is no such tab. */
  records(tabName: string, headerRow: number): SheetRecord[] | undefined;
}

/** A tab by name, ignoring stray spaces around it (the file has " Industries "). */
function findTab(workbook: ExcelJS.Workbook, name: string): ExcelJS.Worksheet | undefined {
  return workbook.worksheets.find((sheet) => normalizeHeader(sheet.name) === name);
}

export function excelBook(workbook: ExcelJS.Workbook): SheetBook {
  return {
    records(tabName, headerRow) {
      const sheet = findTab(workbook, tabName);
      return sheet ? readTab(sheet, headerRow) : undefined;
    },
  };
}

/** An .xlsx download of the sheet (links behind "Here" survive, unlike CSV). */
export async function loadWorkbook(path: string): Promise<SheetBook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path);
  return excelBook(workbook);
}
