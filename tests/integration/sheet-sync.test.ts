import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GoogleConfig } from "@/env";
import type { SyncEvent } from "@/schemas/sheet-sync";
import type { User } from "@/schemas/user";
import { GOOGLE_API } from "@/server/google/config";
import { createLogger } from "@/server/logger";
import { upsertUserOnSignIn } from "@/server/repositories/users";
import { completeGoogleConnection } from "@/server/services/google-connection";
import { saveGoogleSpreadsheet } from "@/server/services/google-sheet-source";
import {
  beginSheetRun,
  getSheetRunStatus,
  getSheetSyncStatus,
  loadSavedDecisions,
  previewSheetSync,
  runProgressRecorder,
  saveSheetDecisions,
  streamSheetSync,
} from "@/server/services/sheet-sync";
import { seedDatabase } from "../../scripts/seed/run";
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

/** A sheet whose portfolio tab lists these project names under the header on row 2. */
function sheetFetch(names: string[]) {
  return vi.fn<typeof fetch>(async (url) => {
    const query = new URL(String(url)).searchParams;
    if (query.get("includeGridData") !== "true") return json({ properties: { title: "Portfolio" }, sheets: [{ properties: { title: "2022-2026" } }] });
    // A row with only a name counts as empty, so each also has a project type.
    const cell = (value: string) => ({ formattedValue: value });
    const rows = [{}, { values: [cell("Project Name"), cell("Project Type")] }, ...names.map((name) => ({ values: [cell(name), cell("Web app")] }))];
    return json({ sheets: [{ properties: { title: "2022-2026" }, data: [{ rowData: rows }] }] });
  });
}

async function collect(events: AsyncIterable<SyncEvent>): Promise<SyncEvent[]> {
  const out: SyncEvent[] = [];
  for await (const event of events) out.push(event);
  return out;
}

let admin: User;

beforeEach(async () => {
  await resetDatabase();
  await seedDatabase({ dryRun: false, log: createLogger({ level: "error", write: () => {} }) });
  admin = await upsertUserOnSignIn({ firebase_uid: "uid-admin", email: "admin@reloadux.com", name: "Admin" }, { promoteToAdmin: true });
  const connected = await completeGoogleConnection(admin, { code: "c1", state: "s1" }, "s1", {
    fetchImpl: vi.fn<typeof fetch>(async (url) =>
      url === GOOGLE_API.userInfoUrl
        ? json({ sub: "1094567890", email: "ops@reloadux.com" })
        : json({ access_token: "ya29.a", expires_in: 3599, refresh_token: "1//r", scope: `openid ${GOOGLE_API.sheetsScope}` }),
    ),
  });
  if (!connected.ok) throw new Error(connected.error);
  await saveGoogleSpreadsheet(admin, connected.value.id, ID, { fetchImpl: sheetFetch([]) });
});

describe("previewSheetSync", () => {
  it("lists rows that need a decision, and writes nothing", async () => {
    const result = await previewSheetSync({ fetchImpl: sheetFetch(["Totally Unknown Venture"]) });

    if (!result.ok) throw new Error(result.error);
    expect(result.value.title).toBe("Portfolio");
    expect(result.value.unsure.map((row) => row.name)).toEqual(["Totally Unknown Venture"]);
    expect(result.value.summary).toMatchObject({ rows: 1, needsDecision: 1, created: 0 });
    expect(result.value.projects.some((project) => project.slug === "ledgerly")).toBe(true);
    expect((await getSheetSyncStatus()).latestRun).toBeNull();
  });

  it("applies saved decisions", async () => {
    await saveSheetDecisions(admin.id, [{ name: "Totally Unknown Venture", choice: "skip" }]);
    const result = await previewSheetSync({ fetchImpl: sheetFetch(["Totally Unknown Venture"]) });

    if (!result.ok) throw new Error(result.error);
    expect(result.value.unsure).toEqual([]);
    expect(result.value.summary.skipped).toBe(1);
    expect(result.value.decided).toEqual([{ name: "Totally Unknown Venture", choice: "skip" }]);
  });
});

describe("saveSheetDecisions", () => {
  it("saves, replaces and clears decisions by sheet name", async () => {
    expect(await saveSheetDecisions(admin.id, [{ name: "Ledgerly old", choice: "ledgerly" }, { name: "Other", choice: "new" }])).toEqual({
      ok: true,
      value: { saved: 2, cleared: 0 },
    });
    await saveSheetDecisions(admin.id, [{ name: "Ledgerly old", choice: "skip" }, { name: "Other", choice: "" }]);

    expect(await loadSavedDecisions()).toEqual({ "Ledgerly old": "skip" });
  });

  it("refuses a project that doesn't exist, and input that isn't a list", async () => {
    expect(await saveSheetDecisions(admin.id, [{ name: "X", choice: "no-such-project" }])).toEqual({ ok: false, error: "unknown_project" });
    expect(await saveSheetDecisions(admin.id, { X: "new" })).toEqual({ ok: false, error: "invalid" });
    expect(await loadSavedDecisions()).toEqual({});
  });
});

describe("streamSheetSync", () => {
  it("streams progress, then records the run as last synced", async () => {
    const events = await collect(streamSheetSync(admin.id, { fetchImpl: sheetFetch(["Totally Unknown Venture", "Another Unknown"]), claude: null }));

    expect(events.filter((event) => event.type === "progress").map((event) => event.type === "progress" && event.done)).toEqual([1, 2]);
    expect(events.at(-1)).toMatchObject({ type: "done", summary: { rows: 2, needsDecision: 2 } });
    expect((await getSheetSyncStatus()).latestRun).toMatchObject({ status: "succeeded", started_by: admin.id, spreadsheet_id: ID, summary: { needsDecision: 2 } });
  });

  it("refuses to start while another run is going", async () => {
    await beginSheetRun("system:sheet-import");

    const events = await collect(streamSheetSync(admin.id, { fetchImpl: sheetFetch(["Totally Unknown Venture"]), claude: null }));

    expect(events.at(-1)).toEqual({ type: "error", message: expect.stringContaining("already running"), code: "already_running" });
  });

  it("takes over a run that has been stuck for too long", async () => {
    const stale = await beginSheetRun("system:sheet-import");
    expect(stale).not.toBeNull();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 31 * 60_000);
    try {
      const events = await collect(streamSheetSync(admin.id, { fetchImpl: sheetFetch([]), claude: null }));
      expect(events.at(-1)).toMatchObject({ type: "done" });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("run progress", () => {
  it("is saved while running, so another tab can follow it", async () => {
    const run = await beginSheetRun("system:sheet-import");
    if (!run) throw new Error("expected a run");
    const progress = runProgressRecorder(run, { minIntervalMs: 0 });

    progress.record({ done: 1, total: 3, label: "Vocable" });
    progress.record({ done: 2, total: 3, label: "Ledgerly" });
    await progress.settled();

    expect(await getSheetRunStatus()).toEqual({ run: { status: "running", progress: { done: 2, total: 3, label: "Ledgerly" } } });
  });

  it("skips writes closer together than the interval, unless forced", async () => {
    const run = await beginSheetRun("system:sheet-import");
    if (!run) throw new Error("expected a run");
    const progress = runProgressRecorder(run, { minIntervalMs: 60_000 });

    progress.record({ done: 1, total: 3, label: "first" });
    progress.record({ done: 2, total: 3, label: "skipped" });
    await progress.settled();
    expect((await getSheetRunStatus()).run?.progress?.label).toBe("first");

    progress.record({ done: 3, total: 3, label: "forced" }, { force: true });
    await progress.settled();
    expect((await getSheetRunStatus()).run?.progress?.label).toBe("forced");
  });

  it("is kept with the run after it finishes", async () => {
    await collect(streamSheetSync(admin.id, { fetchImpl: sheetFetch(["Totally Unknown Venture"]), claude: null }));
    const { run } = await getSheetRunStatus();
    expect(run).toMatchObject({ status: "succeeded", summary: { needsDecision: 1 } });
    expect(run?.progress?.label).toBeTruthy();
  });
});

describe("onWritesDone", () => {
  it("fires once when the import finishes", async () => {
    const onWritesDone = vi.fn();
    await collect(streamSheetSync(admin.id, { fetchImpl: sheetFetch(["Totally Unknown Venture"]), claude: null, onWritesDone }));
    expect(onWritesDone).toHaveBeenCalledTimes(1);
  });

  it("fires when the import never starts", async () => {
    await beginSheetRun("system:sheet-import");
    const onWritesDone = vi.fn();
    await collect(streamSheetSync(admin.id, { fetchImpl: sheetFetch([]), claude: null, onWritesDone }));
    expect(onWritesDone).toHaveBeenCalledTimes(1);
  });

  it("fires when the reader leaves before the sheet is opened", async () => {
    const onWritesDone = vi.fn();
    const events = streamSheetSync(admin.id, { fetchImpl: sheetFetch([]), claude: null, onWritesDone });
    await events.next();
    await events.return(undefined);
    expect(onWritesDone).toHaveBeenCalledTimes(1);
  });

  it("waits for the import when the reader leaves once it has started", async () => {
    const onWritesDone = vi.fn();
    const events = streamSheetSync(admin.id, { fetchImpl: sheetFetch(["Totally Unknown Venture"]), claude: null, onWritesDone });
    await events.next();
    await events.next();
    await events.return(undefined);

    await vi.waitFor(async () => expect((await getSheetRunStatus()).run?.status).toBe("succeeded"));
    expect(onWritesDone).toHaveBeenCalledTimes(1);
  });
});
