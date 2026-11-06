import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/server/db/client";
import { notionConnections } from "@/server/db/schema";
import type { NotionConfig } from "@/env";
import type { User } from "@/schemas/user";
import { decryptSecret } from "@/server/crypto/secret-box";
import { upsertUserOnSignIn } from "@/server/repositories/users";
import { completeNotionConnection, disconnectNotion, getNotionStatus, startNotionConnection } from "@/server/services/notion-connection";
import { resetDatabase } from "./database";

const notion = vi.hoisted(() => ({ config: null as NotionConfig | null, problems: null as string[] | null }));
vi.mock("@/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/env")>();
  return {
    ...actual,
    getNotionConfig: () => {
      if (notion.problems) throw new actual.EnvError(notion.problems);
      return notion.config;
    },
  };
});

const key = randomBytes(32);
const CONFIG: NotionConfig = {
  clientId: "client-123",
  clientSecret: "secret-456",
  encryptionKey: key,
  redirectUri: "http://localhost:3000/api/notion/callback",
};
const WORKSPACE_ID = "5d2f7c33-0b8e-4a91-8c6d-7e4a9b1f2c22";
const tokens = (access: string) => ({
  access_token: access,
  token_type: "bearer",
  refresh_token: `${access}-refresh`,
  bot_id: "1c9e8a54-5a4f-4b7e-9d3a-2f6c1b0e7a11",
  workspace_id: WORKSPACE_ID,
  workspace_name: "Reloadux Team",
  workspace_icon: null,
  owner: { type: "user", user: { id: "u1" } },
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const tokenFetch = (access: string) => vi.fn(async () => json(tokens(access)));

let admin: User;

async function storedRow() {
  const [row] = await (await getDb()).select().from(notionConnections);
  return row;
}

beforeEach(async () => {
  await resetDatabase();
  notion.config = CONFIG;
  notion.problems = null;
  admin = await upsertUserOnSignIn({ firebase_uid: "uid-admin", email: "admin@reloadux.com", name: "Admin" }, { promoteToAdmin: true });
});

describe("startNotionConnection", () => {
  it("returns Notion's authorize URL carrying a fresh state", () => {
    const result = startNotionConnection();
    if (!result.ok) throw new Error("expected ok");
    expect(new URL(result.value.url).searchParams.get("state")).toBe(result.value.state);
  });

  it("says when Notion isn't configured", () => {
    notion.config = null;
    expect(startNotionConnection()).toEqual({ ok: false, error: "not_configured" });
  });
});

describe("completeNotionConnection", () => {
  it("stores the workspace with encrypted tokens", async () => {
    const result = await completeNotionConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl: tokenFetch("ntn_a") });

    expect(result).toMatchObject({ ok: true, value: { workspace_id: WORKSPACE_ID, workspace_name: "Reloadux Team", connected_by: admin.id } });
    expect(JSON.stringify(result)).not.toContain("ntn_a");
    const row = await storedRow();
    expect(row?.access_token_encrypted).not.toContain("ntn_a");
    expect(decryptSecret(row?.access_token_encrypted ?? "", key)).toBe("ntn_a");
    expect(decryptSecret(row?.refresh_token_encrypted ?? "", key)).toBe("ntn_a-refresh");
  });

  it("refuses a callback whose state doesn't match, before calling Notion", async () => {
    const fetchImpl = tokenFetch("ntn_a");
    expect(await completeNotionConnection(admin, { code: "c1", state: "forged" }, "s1", { fetchImpl })).toEqual({ ok: false, error: "invalid_state" });
    expect(await completeNotionConnection(admin, { code: "c1", state: "s1" }, undefined, { fetchImpl })).toEqual({ ok: false, error: "invalid_state" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports a cancel in Notion as denied", async () => {
    const fetchImpl = tokenFetch("ntn_a");
    expect(await completeNotionConnection(admin, { error: "access_denied", state: "s1" }, "s1", { fetchImpl })).toEqual({ ok: false, error: "denied" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reports a failed exchange and stores nothing", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "invalid_grant" }, 400));
    expect(await completeNotionConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl })).toEqual({ ok: false, error: "failed" });
    expect(await storedRow()).toBeUndefined();
  });

  it("reuses the workspace's row when it's connected again after a disconnect", async () => {
    await completeNotionConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl: tokenFetch("ntn_a") });
    const [first] = (await getNotionStatus()).connections;
    await disconnectNotion(admin, first?.id ?? "", { fetchImpl: vi.fn(async () => json({})) });

    await completeNotionConnection(admin, { code: "c2", state: "s2" }, "s2", { fetchImpl: tokenFetch("ntn_b") });

    const { connections } = await getNotionStatus();
    expect(connections.map((c) => c.id)).toEqual([first?.id]);
    expect(decryptSecret((await storedRow())?.access_token_encrypted ?? "", key)).toBe("ntn_b");
    expect(await (await getDb()).$count(notionConnections)).toBe(1);
  });
});

describe("disconnectNotion", () => {
  async function connect() {
    const result = await completeNotionConnection(admin, { code: "c1", state: "s1" }, "s1", { fetchImpl: tokenFetch("ntn_a") });
    if (!result.ok) throw new Error("expected ok");
    return result.value;
  }

  it("revokes the token in Notion, erases it here and hides the connection", async () => {
    const connection = await connect();
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ request_id: "r1" }));

    expect(await disconnectNotion(admin, connection.id, { fetchImpl })).toEqual({ ok: true, value: undefined });

    expect(JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))).toEqual({ token: "ntn_a" });
    const row = await storedRow();
    expect(row).toMatchObject({ access_token_encrypted: null, refresh_token_encrypted: null, updated_by: admin.id });
    expect(row?.deleted_at).toBeInstanceOf(Date);
    expect((await getNotionStatus()).connections).toEqual([]);
  });

  it("keeps the connection when Notion can't confirm the revoke, so the admin can retry", async () => {
    const connection = await connect();
    expect(await disconnectNotion(admin, connection.id, { fetchImpl: vi.fn(async () => json({}, 503)) })).toEqual({ ok: false, error: "revoke_failed" });
    expect((await getNotionStatus()).connections.map((c) => c.id)).toEqual([connection.id]);
    expect(decryptSecret((await storedRow())?.access_token_encrypted ?? "", key)).toBe("ntn_a");
  });

  it("disconnects when Notion says the token is already invalid", async () => {
    const connection = await connect();
    expect(await disconnectNotion(admin, connection.id, { fetchImpl: vi.fn(async () => json({ error: "invalid_token" }, 401)) })).toMatchObject({ ok: true });
    expect((await getNotionStatus()).connections).toEqual([]);
  });

  it("reports an unknown or already-disconnected connection", async () => {
    const connection = await connect();
    const fetchImpl = vi.fn(async () => json({}));
    await disconnectNotion(admin, connection.id, { fetchImpl });
    expect(await disconnectNotion(admin, connection.id, { fetchImpl })).toEqual({ ok: false, error: "not_found" });
  });
});

describe("getNotionStatus", () => {
  it("is unconfigured with no connections when the env isn't set", async () => {
    notion.config = null;
    expect(await getNotionStatus()).toEqual({ configured: false, setupProblems: [], connections: [] });
  });

  it("reports a half-finished setup instead of throwing, and refuses to start", async () => {
    notion.problems = ["NOTION_OAUTH_CLIENT_SECRET: is required"];
    expect(await getNotionStatus()).toEqual({ configured: false, setupProblems: ["NOTION_OAUTH_CLIENT_SECRET: is required"], connections: [] });
    expect(startNotionConnection()).toEqual({ ok: false, error: "not_configured" });
  });
});
