import ExcelJS from "exceljs";
import { describe, expect, it, vi } from "vitest";
import type { SheetsApiSpreadsheet } from "@/schemas/google";
import type { GoogleSheetsClient } from "@/server/google/sheets-client";
import { cellFromApi, googleBook, loadGoogleBook, rowsFromGrid } from "./google-book";
import { excelBook } from "./workbook";

const value = (formattedValue: string, extra: object = {}) => ({ formattedValue, ...extra });

describe("cellFromApi", () => {
  it("keeps the shown text and the link behind the whole cell", () => {
    expect(cellFromApi(value(" Here ", { hyperlink: "https://figma.com/file/abc" }))).toEqual({ text: "Here", urls: ["https://figma.com/file/abc"] });
  });

  it("collects links on part of the text and links typed into it, once each", () => {
    const cell = cellFromApi(
      value("Deck: https://drive.google.com/x and Here", {
        textFormatRuns: [{}, { format: { link: { uri: "https://dribbble.com/shots/1" } } }, { format: { link: { uri: "https://dribbble.com/shots/1" } } }],
      }),
    );
    expect(cell.urls).toEqual(["https://dribbble.com/shots/1", "https://drive.google.com/x"]);
  });

  it("reads an empty cell as empty", () => {
    expect(cellFromApi({})).toEqual({ text: "", urls: [] });
  });
});

describe("rowsFromGrid", () => {
  it("numbers rows from 1 and keeps gaps, shifted when the grid starts further down or right", () => {
    const rows = rowsFromGrid([{ startRow: 2, startColumn: 1, rowData: [{ values: [value("a"), value("b")] }, {}, { values: [value("c")] }] }]);
    expect(rows.map((row) => row.number)).toEqual([3, 4, 5]);
    expect(rows[0]?.cells[0]).toBeUndefined();
    expect(rows[0]?.cells[1]?.text).toBe("a");
    expect(rows[2]?.cells[1]?.text).toBe("c");
  });
});

// The portfolio tab's shape: a title row, headers on row 2, then projects.
const portfolio: SheetsApiSpreadsheet = {
  sheets: [
    {
      properties: { title: " 2022-2026 " },
      data: [
        {
          rowData: [
            { values: [value("Portfolio tracker")] },
            { values: [value("Project Name"), value(""), value("Figma  Project Link"), value("Web App")] },
            { values: [value("Vocable"), value("ignored: no header"), value("Here", { hyperlink: "https://figma.com/file/v" }), value("TRUE")] },
            {},
            { values: [value("Elia Wellness")] },
          ],
        },
      ],
    },
  ],
};

describe("googleBook", () => {
  it("reads a tab by name, ignoring stray spaces, keyed by the header row", () => {
    const records = googleBook(portfolio).records("2022-2026", 2);
    expect(records).toEqual([
      {
        tab: " 2022-2026 ",
        row: 3,
        cells: {
          "Project Name": { text: "Vocable", urls: [] },
          "Figma Project Link": { text: "Here", urls: ["https://figma.com/file/v"] },
          "Web App": { text: "TRUE", urls: [] },
        },
      },
      { tab: " 2022-2026 ", row: 5, cells: { "Project Name": { text: "Elia Wellness", urls: [] } } },
    ]);
  });

  it("says when the tab isn't there", () => {
    expect(googleBook(portfolio).records("Form Responses 1", 1)).toBeUndefined();
  });

  it("gives the same records as the .xlsx reader for the same sheet", async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(" 2022-2026 ");
    sheet.getRow(1).values = ["Portfolio tracker"];
    sheet.getRow(2).values = ["Project Name", "", "Figma  Project Link", "Web App"];
    sheet.getRow(3).values = ["Vocable", "ignored: no header", { text: "Here", hyperlink: "https://figma.com/file/v" }, "TRUE"];
    sheet.getRow(5).values = ["Elia Wellness"];

    expect(excelBook(workbook).records("2022-2026", 2)).toEqual(googleBook(portfolio).records("2022-2026", 2));
  });
});

describe("loadGoogleBook", () => {
  it("fetches only the tabs the import needs, by their real titles", async () => {
    const client: GoogleSheetsClient = {
      tabTitles: vi.fn(async () => ({ title: "Portfolio", tabs: [" 2022-2026 ", "Mockups", "Form Responses 1"] })),
      tabs: vi.fn(async () => portfolio),
    };

    const { title, book } = await loadGoogleBook(client, "sheet-id", ["2022-2026", "Form Responses 1"]);

    expect(title).toBe("Portfolio");
    expect(client.tabs).toHaveBeenCalledWith("sheet-id", [" 2022-2026 ", "Form Responses 1"]);
    expect(book.records("2022-2026", 2)).toHaveLength(2);
  });

  it("doesn't fetch cells when none of the tabs exist", async () => {
    const client: GoogleSheetsClient = { tabTitles: vi.fn(async () => ({ tabs: ["Sheet1"] })), tabs: vi.fn() };
    const { book } = await loadGoogleBook(client, "sheet-id", ["2022-2026"]);
    expect(client.tabs).not.toHaveBeenCalled();
    expect(book.records("2022-2026", 2)).toBeUndefined();
  });
});
