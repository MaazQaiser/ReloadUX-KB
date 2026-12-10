import { describe, expect, it, vi } from "vitest";
import { GOOGLE_API } from "./config";
import { createGoogleSheetsClient, GoogleSheetsError, tabRange } from "./sheets-client";

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
const noSleep = vi.fn(async () => {});
const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";

describe("tabRange", () => {
  it("quotes a tab title and doubles quotes inside it", () => {
    expect(tabRange("2022-2026")).toBe("'2022-2026'");
    expect(tabRange("Bob's tab")).toBe("'Bob''s tab'");
  });
});

describe("tabTitles", () => {
  it("asks only for titles, with the access token", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ properties: { title: "Portfolio" }, sheets: [{ properties: { title: "2022-2026" } }] }));

    expect(await createGoogleSheetsClient("ya29.a", { fetchImpl }).tabTitles(ID)).toEqual({ title: "Portfolio", tabs: ["2022-2026"] });

    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    const parsed = new URL(String(url));
    expect(`${parsed.origin}${parsed.pathname}`).toBe(`${GOOGLE_API.sheetsBaseUrl}/spreadsheets/${ID}`);
    expect(parsed.searchParams.get("includeGridData")).toBeNull();
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer ya29.a");
  });
});

describe("tabs", () => {
  it("asks for grid data of each named tab, trimmed to text and links", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ sheets: [{ properties: { title: "2022-2026" }, data: [{ rowData: [] }] }] }));

    const spreadsheet = await createGoogleSheetsClient("ya29.a", { fetchImpl }).tabs(ID, ["2022-2026", "Form Responses 1"]);

    expect(spreadsheet.sheets.map((sheet) => sheet.properties.title)).toEqual(["2022-2026"]);
    const parsed = new URL(String(fetchImpl.mock.calls[0]?.[0]));
    expect(parsed.searchParams.get("includeGridData")).toBe("true");
    expect(parsed.searchParams.getAll("ranges")).toEqual(["'2022-2026'", "'Form Responses 1'"]);
    expect(parsed.searchParams.get("fields")).toContain("formattedValue,hyperlink");
  });

  it("refuses a response with an unexpected shape", async () => {
    const fetchImpl = vi.fn(async () => json({ sheets: [{ properties: {} }] }));
    await expect(createGoogleSheetsClient("ya29.a", { fetchImpl }).tabs(ID, ["x"])).rejects.toThrow("unexpected shape");
  });
});

describe("retries", () => {
  it("waits out a rate limit, using Retry-After, then succeeds", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({}, 429, { "retry-after": "2" }))
      .mockResolvedValueOnce(json({ sheets: [] }));
    const sleep = vi.fn(async () => {});

    expect(await createGoogleSheetsClient("ya29.a", { fetchImpl, sleep }).tabTitles(ID)).toEqual({ title: undefined, tabs: [] });
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it("gives up after the retry limit with the status", async () => {
    const fetchImpl = vi.fn(async () => json({}, 503));
    await expect(createGoogleSheetsClient("ya29.a", { fetchImpl, sleep: noSleep }).tabTitles(ID)).rejects.toMatchObject({ status: 503 });
    expect(fetchImpl).toHaveBeenCalledTimes(GOOGLE_API.maxRetries + 1);
  });

  it("doesn't retry a refusal, and doesn't echo the body", async () => {
    const fetchImpl = vi.fn(async () => json({ error: { message: "Vocable row 3 is private" } }, 403));
    const failure = createGoogleSheetsClient("ya29.a", { fetchImpl, sleep: noSleep }).tabTitles(ID);
    await expect(failure).rejects.toThrow(GoogleSheetsError);
    await expect(failure).rejects.toMatchObject({ status: 403 });
    await expect(failure).rejects.not.toThrow(/Vocable/);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
