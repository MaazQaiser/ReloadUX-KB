import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GoogleConfig } from "@/env";
import type { User } from "@/schemas/user";
import { GOOGLE_API } from "@/server/google/config";
import { upsertUserOnSignIn } from "@/server/repositories/users";
import { completeGoogleConnection, disconnectGoogle, getGoogleStatus } from "@/server/services/google-connection";
import { clearGoogleSpreadsheet, openPortfolioSpreadsheet, saveGoogleSpreadsheet } from "@/server/services/google-sheet-source";
import { resetDatabase } from "./database";

vi.mock("@/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/env")>();
  const config: GoogleConfig = {
    clientId: "123-abc.apps.googleusercontent.com",
    clientSecret: "secret-456",
    encryptionKey: randomBytes(32),
    redirectUri: "http://localhost:3000/api/google/callback",
  };
  return { ...actual, getGoogleConfig: () => config };
});

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const noSleep = async () => {};

let admin: User;

beforeEach(async () => {
  await resetDatabase();
  admin = await upsertUserOnSignIn({ firebase_uid: "uid-admin", email: "admin@reloadux.com", name: "Admin" }, { promoteToAdmin: true });
});

async function connect() {
  const fetchImpl = vi.fn<typeof fetch>(async (url) =>
    url === GOOGLE_API.userInfoUrl
      ? json({ sub: "1094567890", email: "ops@reloadux.com" })
      : json({ access_token: "ya29.a", expires_in: 3599, refresh_token: "1//r", scope: `openid ${GOOGLE_API.sheetsScope}` }),
  );
  const result = await completeGoogleConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl });
  if (!result.ok) throw new Error(`expected ok, got ${result.error}`);
  return result.value;
}

const titlesFetch = () => vi.fn<typeof fetch>(async () => json({ properties: { title: " Portfolio 2022-2026 " }, sheets: [{ properties: { title: "2022-2026" } }] }));

describe("openPortfolioSpreadsheet", () => {
  it("says when no Google account is connected", async () => {
    expect(await openPortfolioSpreadsheet(ID)).toEqual({ ok: false, error: "not_connected" });
  });

  it("reads the portfolio tabs with the connected account's token", async () => {
    await connect();
    const fetchImpl = vi.fn<typeof fetch>(async (url) => {
      const query = new URL(String(url)).searchParams;
      if (query.get("includeGridData") !== "true") return json({ properties: { title: "Portfolio" }, sheets: [{ properties: { title: "2022-2026" } }, { properties: { title: "Stats" } }] });
      return json({
        sheets: [
          {
            properties: { title: "2022-2026" },
            data: [{ rowData: [{}, { values: [{ formattedValue: "Project Name" }] }, { values: [{ formattedValue: "Vocable" }] }] }],
          },
        ],
      });
    });

    const result = await openPortfolioSpreadsheet(ID, { fetchImpl });

    if (!result.ok) throw new Error(`expected ok, got ${result.error}`);
    expect(result.value.title).toBe("Portfolio");
    expect(result.value.book.records("2022-2026", 2)?.map((record) => record.cells["Project Name"]?.text)).toEqual(["Vocable"]);
    expect(new URL(String(fetchImpl.mock.calls[1]?.[0])).searchParams.getAll("ranges")).toEqual(["'2022-2026'"]);
    expect(new Headers(fetchImpl.mock.calls[0]?.[1]?.headers).get("authorization")).toBe("Bearer ya29.a");
  });

  it.each([
    [404, "not_found"],
    [403, "no_access"],
    [401, "reconnect_needed"],
  ] as const)("turns Google's %i into %s", async (status, error) => {
    await connect();
    expect(await openPortfolioSpreadsheet(ID, { fetchImpl: vi.fn(async () => json({}, status)), sleep: noSleep })).toEqual({ ok: false, error });
  });
});

describe("saveGoogleSpreadsheet", () => {
  it("checks the account can open the sheet, then keeps its id and title", async () => {
    const connection = await connect();
    const fetchImpl = titlesFetch();

    const result = await saveGoogleSpreadsheet(admin, connection.id, `https://docs.google.com/spreadsheets/d/${ID}/edit?gid=4#gid=4`, { fetchImpl });

    expect(result).toMatchObject({ ok: true, value: { spreadsheet_id: ID, spreadsheet_title: "Portfolio 2022-2026", updated_by: admin.id } });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain(`/spreadsheets/${ID}?`);
    expect((await getGoogleStatus()).connections[0]).toMatchObject({ spreadsheet_id: ID, spreadsheet_title: "Portfolio 2022-2026" });
  });

  it("refuses something that isn't a Sheets link or id, before calling Google", async () => {
    const connection = await connect();
    const fetchImpl = titlesFetch();
    expect(await saveGoogleSpreadsheet(admin, connection.id, "portfolio sheet", { fetchImpl })).toEqual({ ok: false, error: "invalid_ref" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each([
    [404, "not_found"],
    [403, "no_access"],
  ] as const)("saves nothing when Google answers %i", async (status, error) => {
    const connection = await connect();
    expect(await saveGoogleSpreadsheet(admin, connection.id, ID, { fetchImpl: vi.fn(async () => json({}, status)), sleep: noSleep })).toEqual({ ok: false, error });
    expect((await getGoogleStatus()).connections[0]?.spreadsheet_id).toBeUndefined();
  });

  it("refuses a connection that was disconnected", async () => {
    const connection = await connect();
    await disconnectGoogle(admin, connection.id, { fetchImpl: vi.fn(async () => json({})) });
    expect(await saveGoogleSpreadsheet(admin, connection.id, ID, { fetchImpl: titlesFetch() })).toEqual({ ok: false, error: "connection_not_found" });
  });

  it("is forgotten on disconnect, so a reconnect starts without a sheet", async () => {
    const connection = await connect();
    await saveGoogleSpreadsheet(admin, connection.id, ID, { fetchImpl: titlesFetch() });
    await disconnectGoogle(admin, connection.id, { fetchImpl: vi.fn(async () => json({})) });

    await connect();

    expect((await getGoogleStatus()).connections[0]?.spreadsheet_id).toBeUndefined();
  });
});

describe("clearGoogleSpreadsheet", () => {
  it("forgets the saved sheet", async () => {
    const connection = await connect();
    await saveGoogleSpreadsheet(admin, connection.id, ID, { fetchImpl: titlesFetch() });

    expect(await clearGoogleSpreadsheet(admin, connection.id)).toMatchObject({ ok: true });
    expect((await getGoogleStatus()).connections[0]?.spreadsheet_id).toBeUndefined();
  });
});

describe("openPortfolioSpreadsheet without an id", () => {
  it("says when no sheet is saved", async () => {
    await connect();
    expect(await openPortfolioSpreadsheet(undefined, { fetchImpl: vi.fn() })).toEqual({ ok: false, error: "no_spreadsheet" });
  });

  it("reads the sheet saved in Settings", async () => {
    const connection = await connect();
    await saveGoogleSpreadsheet(admin, connection.id, ID, { fetchImpl: titlesFetch() });
    const fetchImpl = titlesFetch();

    const result = await openPortfolioSpreadsheet(undefined, { fetchImpl });

    expect(result).toMatchObject({ ok: true, value: { title: " Portfolio 2022-2026 " } });
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain(`/spreadsheets/${ID}?`);
  });
});
