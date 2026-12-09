import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GoogleConfig } from "@/env";
import type { User } from "@/schemas/user";
import { getDb } from "@/server/db/client";
import { googleConnections } from "@/server/db/schema";
import { decryptSecret } from "@/server/crypto/secret-box";
import { GOOGLE_API } from "@/server/google/config";
import { upsertUserOnSignIn } from "@/server/repositories/users";
import {
  completeGoogleConnection,
  disconnectGoogle,
  getGoogleAccessToken,
  getGoogleStatus,
  startGoogleConnection,
} from "@/server/services/google-connection";
import { resetDatabase } from "./database";

const google = vi.hoisted(() => ({ config: null as GoogleConfig | null, problems: null as string[] | null }));
vi.mock("@/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/env")>();
  return {
    ...actual,
    getGoogleConfig: () => {
      if (google.problems) throw new actual.EnvError(google.problems);
      return google.config;
    },
  };
});

const key = randomBytes(32);
const CONFIG: GoogleConfig = {
  clientId: "123-abc.apps.googleusercontent.com",
  clientSecret: "secret-456",
  encryptionKey: key,
  redirectUri: "http://localhost:3000/api/google/callback",
};
const SCOPE = `openid ${GOOGLE_API.sheetsScope} https://www.googleapis.com/auth/userinfo.email`;
const ACCOUNT = { sub: "1094567890", email: "Ops@Reloadux.com", email_verified: true };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** Answers Google's token, userinfo and revoke endpoints the way a successful connect sees them. */
function googleFetch(access: string, overrides: { scope?: string; refresh?: string | null } = {}) {
  return vi.fn<typeof fetch>(async (url) => {
    if (url === GOOGLE_API.userInfoUrl) return json(ACCOUNT);
    if (url === GOOGLE_API.revokeUrl) return json({});
    const refresh = overrides.refresh === undefined ? `${access}-refresh` : overrides.refresh;
    return json({ access_token: access, expires_in: 3599, scope: overrides.scope ?? SCOPE, ...(refresh ? { refresh_token: refresh } : {}) });
  });
}

let admin: User;

async function storedRow() {
  const [row] = await (await getDb()).select().from(googleConnections);
  return row;
}

async function connect(access = "ya29.a") {
  const result = await completeGoogleConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl: googleFetch(access) });
  if (!result.ok) throw new Error(`expected ok, got ${result.error}`);
  return result.value;
}

beforeEach(async () => {
  await resetDatabase();
  google.config = CONFIG;
  google.problems = null;
  admin = await upsertUserOnSignIn({ firebase_uid: "uid-admin", email: "admin@reloadux.com", name: "Admin" }, { promoteToAdmin: true });
});

describe("startGoogleConnection", () => {
  it("returns Google's authorize URL carrying a fresh state", () => {
    const result = startGoogleConnection();
    if (!result.ok) throw new Error("expected ok");
    expect(new URL(result.value.url).searchParams.get("state")).toBe(result.value.state);
  });

  it("says when Google isn't configured", () => {
    google.config = null;
    expect(startGoogleConnection()).toEqual({ ok: false, error: "not_configured" });
  });
});

describe("completeGoogleConnection", () => {
  it("stores the account with encrypted tokens and an expiry", async () => {
    const before = Date.now();
    const result = await completeGoogleConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl: googleFetch("ya29.a") });

    expect(result).toMatchObject({ ok: true, value: { google_account_id: "1094567890", email: "ops@reloadux.com", connected_by: admin.id } });
    expect(JSON.stringify(result)).not.toContain("ya29.a");
    const row = await storedRow();
    expect(row?.access_token_encrypted).not.toContain("ya29.a");
    expect(decryptSecret(row?.access_token_encrypted ?? "", key)).toBe("ya29.a");
    expect(decryptSecret(row?.refresh_token_encrypted ?? "", key)).toBe("ya29.a-refresh");
    expect(row?.access_token_expires_at?.getTime()).toBeGreaterThanOrEqual(before + 3599 * 1000);
  });

  it("refuses a callback whose state doesn't match, before calling Google", async () => {
    const fetchImpl = googleFetch("ya29.a");
    expect(await completeGoogleConnection(admin, { code: "c1", state: "forged" }, "s1", { fetchImpl })).toEqual({ ok: false, error: "invalid_state" });
    expect(await completeGoogleConnection(admin, { code: "c1", state: "s1" }, undefined, { fetchImpl })).toEqual({ ok: false, error: "invalid_state" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports a cancel in Google as denied", async () => {
    const fetchImpl = googleFetch("ya29.a");
    expect(await completeGoogleConnection(admin, { error: "access_denied", state: "s1" }, "s1", { fetchImpl })).toEqual({ ok: false, error: "denied" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refuses a grant without Sheets access, revokes it and stores nothing", async () => {
    const fetchImpl = googleFetch("ya29.a", { scope: "openid https://www.googleapis.com/auth/userinfo.email" });

    expect(await completeGoogleConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl })).toEqual({ ok: false, error: "missing_scope" });

    expect(fetchImpl.mock.calls.map(([url]) => url)).toEqual([GOOGLE_API.tokenUrl, GOOGLE_API.revokeUrl]);
    expect(await storedRow()).toBeUndefined();
  });

  it("fails without a refresh token, since the connection would die within the hour", async () => {
    const fetchImpl = googleFetch("ya29.a", { refresh: null });
    expect(await completeGoogleConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl })).toEqual({ ok: false, error: "failed" });
    expect(await storedRow()).toBeUndefined();
  });

  it("reports a failed exchange and stores nothing", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "invalid_grant" }, 400));
    expect(await completeGoogleConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl })).toEqual({ ok: false, error: "failed" });
    expect(await storedRow()).toBeUndefined();
  });

  it("reuses the account's row when it's connected again after a disconnect", async () => {
    const first = await connect("ya29.a");
    await disconnectGoogle(admin, first.id, { fetchImpl: vi.fn(async () => json({})) });

    await connect("ya29.b");

    expect((await getGoogleStatus()).connections.map((c) => c.id)).toEqual([first.id]);
    expect(decryptSecret((await storedRow())?.access_token_encrypted ?? "", key)).toBe("ya29.b");
    expect(await (await getDb()).$count(googleConnections)).toBe(1);
  });
});

describe("disconnectGoogle", () => {
  it("revokes the refresh token in Google, erases the tokens here and hides the connection", async () => {
    const connection = await connect();
    const fetchImpl = vi.fn<typeof fetch>(async () => json({}));

    expect(await disconnectGoogle(admin, connection.id, { fetchImpl })).toEqual({ ok: true, value: undefined });

    expect(Object.fromEntries(new URLSearchParams(String(fetchImpl.mock.calls[0]?.[1]?.body)))).toEqual({ token: "ya29.a-refresh" });
    const row = await storedRow();
    expect(row).toMatchObject({ access_token_encrypted: null, access_token_expires_at: null, refresh_token_encrypted: null, updated_by: admin.id });
    expect(row?.deleted_at).toBeInstanceOf(Date);
    expect((await getGoogleStatus()).connections).toEqual([]);
  });

  it("keeps the connection when Google can't confirm the revoke, so the admin can retry", async () => {
    const connection = await connect();
    expect(await disconnectGoogle(admin, connection.id, { fetchImpl: vi.fn(async () => json({}, 503)) })).toEqual({ ok: false, error: "revoke_failed" });
    expect((await getGoogleStatus()).connections.map((c) => c.id)).toEqual([connection.id]);
  });

  it("disconnects when Google says the token is already invalid", async () => {
    const connection = await connect();
    expect(await disconnectGoogle(admin, connection.id, { fetchImpl: vi.fn(async () => json({ error: "invalid_token" }, 400)) })).toMatchObject({ ok: true });
    expect((await getGoogleStatus()).connections).toEqual([]);
  });

  it("reports an unknown or already-disconnected connection", async () => {
    const connection = await connect();
    const fetchImpl = vi.fn(async () => json({}));
    await disconnectGoogle(admin, connection.id, { fetchImpl });
    expect(await disconnectGoogle(admin, connection.id, { fetchImpl })).toEqual({ ok: false, error: "not_found" });
  });
});

describe("getGoogleAccessToken", () => {
  const ACTOR = "system:sheet-import";

  it("says when nothing is connected", async () => {
    expect(await getGoogleAccessToken(ACTOR)).toEqual({ ok: false, error: "not_connected" });
  });

  it("uses the stored access token while it's still fresh, without calling Google", async () => {
    await connect("ya29.a");
    const fetchImpl = vi.fn<typeof fetch>();
    expect(await getGoogleAccessToken(ACTOR, { fetchImpl })).toEqual({ ok: true, value: "ya29.a" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("refreshes a token that's about to expire and keeps the new one", async () => {
    const connection = await connect("ya29.a");
    const later = new Date(Date.now() + 3599 * 1000 - GOOGLE_API.refreshMarginMs / 2);
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ access_token: "ya29.fresh", expires_in: 3599, scope: SCOPE }));

    expect(await getGoogleAccessToken(ACTOR, { fetchImpl, now: () => later })).toEqual({ ok: true, value: "ya29.fresh" });

    expect(Object.fromEntries(new URLSearchParams(String(fetchImpl.mock.calls[0]?.[1]?.body)))).toMatchObject({ grant_type: "refresh_token", refresh_token: "ya29.a-refresh" });
    const row = await storedRow();
    expect(decryptSecret(row?.access_token_encrypted ?? "", key)).toBe("ya29.fresh");
    expect(decryptSecret(row?.refresh_token_encrypted ?? "", key)).toBe("ya29.a-refresh");
    expect(row?.updated_by).toBe(ACTOR);
    // Settings shows when an admin connected the account, not when the import last refreshed.
    expect((await getGoogleStatus()).connections[0]?.connected_at).toEqual(connection.connected_at);
  });

  it("asks for a reconnect when Google no longer honours the refresh token", async () => {
    await connect("ya29.a");
    const later = new Date(Date.now() + 2 * 3600 * 1000);
    const fetchImpl = vi.fn(async () => json({ error: "invalid_grant" }, 400));
    expect(await getGoogleAccessToken(ACTOR, { fetchImpl, now: () => later })).toEqual({ ok: false, error: "reconnect_needed" });
  });
});

describe("getGoogleStatus", () => {
  it("is unconfigured with no connections when the env isn't set", async () => {
    google.config = null;
    expect(await getGoogleStatus()).toEqual({ configured: false, setupProblems: [], connections: [] });
  });

  it("reports a half-finished setup instead of throwing, and refuses to start", async () => {
    google.problems = ["GOOGLE_OAUTH_CLIENT_SECRET: is required"];
    expect(await getGoogleStatus()).toEqual({ configured: false, setupProblems: ["GOOGLE_OAUTH_CLIENT_SECRET: is required"], connections: [] });
    expect(startGoogleConnection()).toEqual({ ok: false, error: "not_configured" });
  });
});
