import { describe, expect, it } from "vitest";
import { spreadsheetRefSchema } from "./google";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-x";

describe("spreadsheetRefSchema", () => {
  it("accepts a bare spreadsheet id", () => {
    expect(spreadsheetRefSchema.parse(` ${ID} `)).toBe(ID);
  });

  it("takes the id out of a link copied from the address bar", () => {
    expect(spreadsheetRefSchema.parse(`https://docs.google.com/spreadsheets/d/${ID}/edit#gid=0`)).toBe(ID);
    expect(spreadsheetRefSchema.parse(`https://docs.google.com/spreadsheets/u/1/d/${ID}/edit?usp=sharing`)).toBe(ID);
  });

  it("refuses anything that isn't an id or a Sheets link", () => {
    for (const value of ["", "portfolio", "https://docs.google.com/document/d/abc/edit", `${ID}/../x`]) {
      expect(spreadsheetRefSchema.safeParse(value).success).toBe(false);
    }
  });
});
