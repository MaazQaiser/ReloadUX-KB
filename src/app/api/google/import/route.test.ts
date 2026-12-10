import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readNdjson } from "@/lib/ndjson";
import type { User } from "@/schemas/user";
import * as auth from "@/server/auth";
import * as sync from "@/server/services/sheet-sync";
import { GET, POST } from "./route";

vi.mock("@/server/auth");
vi.mock("@/server/services/sheet-sync");

const ORIGIN = "http://localhost:3000";
const post = (origin: string | null = ORIGIN) =>
  POST(new NextRequest(`${ORIGIN}/api/google/import`, { method: "POST", headers: { host: "localhost:3000", ...(origin ? { origin } : {}) } }));

let adminNumber = 0;

beforeEach(() => {
  vi.resetAllMocks();
  // A fresh admin each test, so the per-admin rate limit starts empty.
  adminNumber += 1;
  const admin = { id: `64b7f0c2a1b2c3d4e5f6${String(adminNumber).padStart(4, "0")}`, role: "admin" } as User;
  vi.mocked(auth.requireApiRole).mockResolvedValue({ ok: true, value: admin });
});

describe("POST /api/google/import", () => {
  it("refuses a cross-site request before checking the session", async () => {
    expect((await post("https://evil.example")).status).toBe(403);
    expect(auth.requireApiRole).not.toHaveBeenCalled();
  });

  it.each([
    ["unauthenticated", 401],
    ["forbidden", 403],
  ] as const)("answers %s with %i and imports nothing", async (error, status) => {
    vi.mocked(auth.requireApiRole).mockResolvedValue({ ok: false, error });
    expect((await post()).status).toBe(status);
    expect(auth.requireApiRole).toHaveBeenCalledWith("admin");
    expect(sync.streamSheetSync).not.toHaveBeenCalled();
  });

  it("streams the import's events as NDJSON", async () => {
    vi.mocked(sync.streamSheetSync).mockImplementation(async function* () {
      yield { type: "status", label: "Opening the sheet" };
      yield { type: "progress", done: 1, total: 1, name: "Vocable" };
    });

    const response = await post();

    expect(response.headers.get("content-type")).toContain("application/x-ndjson");
    const events: unknown[] = [];
    if (response.body) for await (const event of readNdjson(response.body)) events.push(event);
    expect(events).toEqual([
      { type: "status", label: "Opening the sheet" },
      { type: "progress", done: 1, total: 1, name: "Vocable" },
    ]);
  });

  it("limits how often one admin can start an import", async () => {
    vi.mocked(sync.streamSheetSync).mockImplementation(async function* () {});
    for (let i = 0; i < 4; i++) expect((await post()).status).toBe(200);

    const refused = await post();

    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get("retry-after"))).toBeGreaterThan(0);
  });
});

describe("GET /api/google/import", () => {
  it("gives admins the latest run's progress", async () => {
    vi.mocked(sync.getSheetRunStatus).mockResolvedValue({ run: { status: "running", progress: { done: 3, total: 181, label: "Vocable" } } });

    const response = await GET();

    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ run: { status: "running", progress: { done: 3, total: 181, label: "Vocable" } } });
  });

  it("tells nobody else", async () => {
    vi.mocked(auth.requireApiRole).mockResolvedValue({ ok: false, error: "forbidden" });
    expect((await GET()).status).toBe(403);
    expect(sync.getSheetRunStatus).not.toHaveBeenCalled();
  });
});
