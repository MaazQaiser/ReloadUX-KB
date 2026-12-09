import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import type { GoogleConfig } from "@/env";
import { GOOGLE_API } from "./config";
import { buildAuthorizeUrl, exchangeCode, fetchUserInfo, GoogleOAuthError, grantsSheets, refreshAccessToken, revokeToken } from "./oauth";

const config: GoogleConfig = {
  clientId: "123-abc.apps.googleusercontent.com",
  clientSecret: "secret-456",
  encryptionKey: randomBytes(32),
  redirectUri: "http://localhost:3000/api/google/callback",
};

const SCOPE = `openid ${GOOGLE_API.sheetsScope} https://www.googleapis.com/auth/userinfo.email`;
const tokenBody = { access_token: "ya29.access", expires_in: 3599, refresh_token: "1//refresh", scope: SCOPE, token_type: "Bearer", id_token: "x.y.z" };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const form = (init: RequestInit | undefined) => Object.fromEntries(new URLSearchParams(String(init?.body)));

describe("buildAuthorizeUrl", () => {
  it("asks for read-only Sheets and identity, offline, with consent every time", () => {
    const url = new URL(buildAuthorizeUrl(config, "state-xyz"));
    expect(`${url.origin}${url.pathname}`).toBe(GOOGLE_API.authorizeUrl);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      response_type: "code",
      scope: `openid email ${GOOGLE_API.sheetsScope}`,
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "false",
      state: "state-xyz",
    });
  });
});

describe("grantsSheets", () => {
  it("is true only when the read-only Sheets scope was granted", () => {
    expect(grantsSheets(SCOPE)).toBe(true);
    expect(grantsSheets("openid https://www.googleapis.com/auth/userinfo.email")).toBe(false);
    expect(grantsSheets(`${GOOGLE_API.sheetsScope}.extra`)).toBe(false);
  });
});

describe("exchangeCode", () => {
  it("posts the code as a form with the client credentials and parses the tokens", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json(tokenBody));

    const tokens = await exchangeCode(config, "code-1", { fetchImpl });

    expect(tokens).toMatchObject({ access_token: "ya29.access", refresh_token: "1//refresh", expires_in: 3599, scope: SCOPE });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(GOOGLE_API.tokenUrl);
    expect(new Headers(init?.headers).get("content-type")).toBe("application/x-www-form-urlencoded");
    expect(form(init)).toEqual({
      grant_type: "authorization_code",
      code: "code-1",
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
    });
  });

  it("reports the status and Google's error code without echoing the body", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "invalid_grant", error_description: "code-1 is spent" }, 400));
    const failure = exchangeCode(config, "code-1", { fetchImpl });
    await expect(failure).rejects.toThrow(GoogleOAuthError);
    await expect(failure).rejects.toMatchObject({ status: 400, code: "invalid_grant" });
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
    await expect(exchangeCode(config, "code-1", { fetchImpl })).rejects.toThrow(GoogleOAuthError);
  });
});

describe("refreshAccessToken", () => {
  it("posts the refresh token and accepts a response without a new refresh token", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ ...tokenBody, refresh_token: undefined }));

    const tokens = await refreshAccessToken(config, "1//refresh", { fetchImpl });

    expect(tokens.refresh_token).toBeUndefined();
    expect(form(fetchImpl.mock.calls[0]?.[1])).toEqual({
      grant_type: "refresh_token",
      refresh_token: "1//refresh",
      client_id: config.clientId,
      client_secret: config.clientSecret,
    });
  });

  it("surfaces invalid_grant, which means the access was revoked", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "invalid_grant" }, 400));
    await expect(refreshAccessToken(config, "1//refresh", { fetchImpl })).rejects.toMatchObject({ code: "invalid_grant" });
  });
});

describe("fetchUserInfo", () => {
  it("reads the account id and email with the access token", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ sub: "1094567890", email: "Ops@Reloadux.com", email_verified: true }));

    expect(await fetchUserInfo("ya29.access", { fetchImpl })).toEqual({ sub: "1094567890", email: "Ops@Reloadux.com", email_verified: true });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(GOOGLE_API.userInfoUrl);
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer ya29.access");
  });

  it("refuses an account without an id", async () => {
    const fetchImpl = vi.fn(async () => json({ email: "ops@reloadux.com" }));
    await expect(fetchUserInfo("ya29.access", { fetchImpl })).rejects.toThrow("unexpected shape");
  });
});

describe("revokeToken", () => {
  it("posts the token to the revoke endpoint", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({}));
    await revokeToken("1//refresh", { fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(GOOGLE_API.revokeUrl);
    expect(form(init)).toEqual({ token: "1//refresh" });
  });

  it("throws with the status when Google refuses", async () => {
    const fetchImpl = vi.fn(async () => json({ error: "invalid_token" }, 400));
    await expect(revokeToken("1//refresh", { fetchImpl })).rejects.toMatchObject({ status: 400, code: "invalid_token" });
  });
});
