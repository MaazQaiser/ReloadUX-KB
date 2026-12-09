import "server-only";
import type { SheetsApiCell, SheetsApiGrid, SheetsApiSpreadsheet } from "@/schemas/google";
import type { GoogleSheetsClient } from "@/server/google/sheets-client";
import { cellOf, normalizeHeader, recordsFromRows, type GridRow, type SheetBook, type SheetCell } from "./workbook";

/** A Sheets API cell as the import reads it: the shown text, and links on the whole cell or on part of it. */
export function cellFromApi(cell: SheetsApiCell): SheetCell {
  const runLinks = (cell.textFormatRuns ?? []).flatMap((run) => (run.format?.link?.uri ? [run.format.link.uri] : []));
  return cellOf(cell.formattedValue ?? "", [...(cell.hyperlink ? [cell.hyperlink] : []), ...runLinks]);
}

/** A tab's grid as numbered rows, placed where the sheet has them even when Google starts the grid further down or right. */
export function rowsFromGrid(grids: readonly SheetsApiGrid[]): GridRow[] {
  return grids.flatMap((grid) => {
    const firstRow = grid.startRow ?? 0;
    const firstColumn = grid.startColumn ?? 0;
    return (grid.rowData ?? []).map((row, index) => {
      const cells: (SheetCell | undefined)[] = [];
      (row.values ?? []).forEach((cell, column) => {
        cells[firstColumn + column] = cellFromApi(cell);
      });
      return { number: firstRow + index + 1, cells };
    });
  });
}

/** The import's view of the tabs Google returned. */
export function googleBook(spreadsheet: SheetsApiSpreadsheet): SheetBook {
  return {
    records(tabName, headerRow) {
      const tab = spreadsheet.sheets.find((sheet) => normalizeHeader(sheet.properties.title) === tabName);
      return tab ? recordsFromRows(tab.properties.title, rowsFromGrid(tab.data ?? []), headerRow) : undefined;
    },
  };
}

/**
 * Reads only the tabs the import needs, matched by name the way the .xlsx
 * reader matches them (stray spaces ignored), so a large spreadsheet with
 * other tabs isn't downloaded in full.
 */
export async function loadGoogleBook(
  client: GoogleSheetsClient,
  spreadsheetId: string,
  tabNames: readonly string[],
): Promise<{ title?: string; book: SheetBook }> {
  const { title, tabs } = await client.tabTitles(spreadsheetId);
  const wanted = tabs.filter((tab) => tabNames.includes(normalizeHeader(tab)));
  const spreadsheet = wanted.length > 0 ? await client.tabs(spreadsheetId, wanted) : { sheets: [] };
  return { title, book: googleBook(spreadsheet) };
}
