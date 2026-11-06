import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import type { NotionConfig } from "@/env";
import {
  buildAuthorizeUrl,
  createOAuthState,
  exchangeCode,
  NOTION_OAUTH_CONFIG,
  NotionOAuthError,
  revokeToken,
  statesMatch,
} from "./oauth";

const config: NotionConfig = {
  clientId: "client-123",
  clientSecret: "secret-456",
  encryptionKey: randomBytes(32),
  redirectUri: "http://localhost:3000/api/notion/callback",
};

const tokenBody = {
  access_token: "ntn_access",
  token_type: "bearer",
  refresh_token: "ntn_refresh",
  bot_id: "1c9e8a54-5a4f-4b7e-9d3a-2f6c1b0e7a11",
  workspace_id: "5d2f7c33-0b8e-4a91-8c6d-7e4a9b1f2c22",
  workspace_name: "Reloadux Team",
  workspace_icon: null,
  owner: { type: "user", user: { id: "u1" } },
  duplicated_template_id: null,
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("OAuth state", () => {
  it("creates distinct, URL-safe values", () => {
    const state = createOAuthState();
    expect(state).toMatch(/^[\w-]{43}$/);
    expect(createOAuthState()).not.toBe(state);
  });

  it("matches only an identical, present value", () => {
    expect(statesMatch("abc", "abc")).toBe(true);
    expect(statesMatch("abc", "abd")).toBe(false);
    expect(statesMatch("abc", "abcd")).toBe(false);
    expect(statesMatch(undefined, "abc")).toBe(false);
    expect(statesMatch("abc", undefined)).toBe(false);
    expect(statesMatch("", "")).toBe(false);
  });
});

describe("buildAuthorizeUrl", () => {
  it("asks Notion for a user-owned code that comes back to our callback", () => {
    const url = new URL(buildAuthorizeUrl(config, "state-xyz"));
    expect(`${url.origin}${url.pathname}`).toBe(NOTION_OAUTH_CONFIG.authorizeUrl);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: "client-123",
      redirect_uri: "http://localhost:3000/api/notion/callback",
      response_type: "code",
      owner: "user",
      state: "state-xyz",
    });
  });
});

describe("exchangeCode", () => {
  it("posts the code with Basic auth and the API version, and parses the tokens", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json(tokenBody));

    const tokens = await exchangeCode(config, "code-1", { fetchImpl });

    expect(tokens).toMatchObject({ access_token: "ntn_access", refresh_token: "ntn_refresh", workspace_name: "Reloadux Team" });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(NOTION_OAUTH_CONFIG.tokenUrl);
    const headers = new Headers(init?.headers);
    expect(headers.get("authorization")).toBe(`Basic ${Buffer.from("client-123:secret-456").toString("base64")}`);
    expect(headers.get("notion-version")).toBe(NOTION_OAUTH_CONFIG.apiVersion);
    expect(JSON.parse(String(init?.body))).toEqual({
      grant_type: "authorization_code",
      code: "code-1",
      redirect_uri: config.redirectUri,
    });
  });

  it("accepts a response without a refresh token", async () => {
    const fetchImpl = vi.fn(async () => json({ ...tokenBody, refresh_token: null }));
    expect((await exchangeCode(config, "code-1", { fetchImpl })).refresh_token).toBeNull();
  });

  it("reports the status of a refused exchange without echoing the body", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "invalid_grant", message: "code-1 is spent" }, 400));
    const failure = exchangeCode(config, "code-1", { fetchImpl });
    await expect(failure).rejects.toThrow(NotionOAuthError);
    await expect(failure).rejects.toThrow("returned 400");
    await expect(failure).rejects.not.toThrow(/code-1/);
  });

  it("refuses a response missing the access token", async () => {
    const fetchImpl = vi.fn(async () => json({ ...tokenBody, access_token: undefined }));
    await expect(exchangeCode(config, "code-1", { fetchImpl })).rejects.toThrow("unexpected shape");
  });

  it("wraps network failures", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(exchangeCode(config, "code-1", { fetchImpl })).rejects.toThrow(NotionOAuthError);
  });
});

describe("revokeToken", () => {
  it("posts the token to the revoke endpoint", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ request_id: "r1" }));
    await revokeToken(config, "ntn_access", { fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(NOTION_OAUTH_CONFIG.revokeUrl);
    expect(JSON.parse(String(init?.body))).toEqual({ token: "ntn_access" });
  });

  it("throws when Notion refuses", async () => {
    const fetchImpl = vi.fn(async () => json({}, 401));
    await expect(revokeToken(config, "ntn_access", { fetchImpl })).rejects.toThrow("returned 401");
  });
});
