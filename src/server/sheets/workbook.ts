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

/** A cell's text and links, with links typed into the text found too. */
export function readCell(value: unknown): SheetCell {
  const cell = plain(value);
  const typed = cell.text.match(URL_IN_TEXT) ?? [];
  return {
    text: cell.text.trim(),
    urls: [...new Set([...cell.urls, ...typed].map((url) => url.trim()))],
  };
}

/** Every row under the header row that has any text, keyed by header. Columns without a header are left out. */
export function readTab(sheet: ExcelJS.Worksheet, headerRow: number): SheetRecord[] {
  const headers = new Map<number, string>();
  sheet.getRow(headerRow).eachCell({ includeEmpty: false }, (cell, column) => {
    const header = normalizeHeader(readCell(cell.value).text);
    if (header) headers.set(column, header);
  });

  const records: SheetRecord[] = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber <= headerRow) return;
    const cells: Record<string, SheetCell> = {};
    for (const [column, header] of headers) {
      const cell = readCell(row.getCell(column).value);
      if (cell.text || cell.urls.length > 0) cells[header] = cell;
    }
    if (Object.keys(cells).length > 0) records.push({ tab: sheet.name, row: rowNumber, cells });
  });
  return records;
}

export async function loadWorkbook(path: string): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path);
  return workbook;
}

/** A tab by name, ignoring stray spaces around it (the file has " Industries "). */
export function findTab(workbook: ExcelJS.Workbook, name: string): ExcelJS.Worksheet | undefined {
  return workbook.worksheets.find((sheet) => normalizeHeader(sheet.name) === name);
}
