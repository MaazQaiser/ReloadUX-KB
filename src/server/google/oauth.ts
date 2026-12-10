import "server-only";
import { z } from "zod";
import type { GoogleConfig } from "@/env";
import { googleTokenResponseSchema, googleUserInfoSchema, type GoogleTokenResponse, type GoogleUserInfo } from "@/schemas/google";
import { GOOGLE_API } from "./config";

// The state helpers are the same for every OAuth provider; Notion's module already has them.
export { createOAuthState, statesMatch } from "@/server/notion/oauth";

export class GoogleOAuthError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    /** Google's short error code, e.g. "invalid_grant"; never the body, which can echo the code or token. */
    readonly code?: string,
  ) {
    super(message);
    this.name = "GoogleOAuthError";
  }
}

export interface GoogleOAuthOptions {
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
}

const errorBodySchema = z.object({ error: z.string().max(100).optional() }).loose();

export function buildAuthorizeUrl(config: Pick<GoogleConfig, "clientId" | "redirectUri">, state: string): string {
  const url = new URL(GOOGLE_API.authorizeUrl);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: [...GOOGLE_API.identityScopes, GOOGLE_API.sheetsScope].join(" "),
    // A refresh token, so the import keeps working after the hour an access token lasts.
    access_type: "offline",
    // Google only hands out a refresh token on consent; asking every time means a reconnect always gets one.
    prompt: "consent",
    // Only what this flow asks for, not scopes granted to the client before.
    include_granted_scopes: "false",
    state,
  }).toString();
  return url.toString();
}

/** True when Google granted read access to Sheets; people can untick it on the consent screen. */
export function grantsSheets(scope: string): boolean {
  return scope.split(/\s+/).includes(GOOGLE_API.sheetsScope);
}

async function send(url: string, init: RequestInit, options: GoogleOAuthOptions): Promise<Response> {
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    return await fetchImpl(url, { ...init, signal: AbortSignal.timeout(GOOGLE_API.timeoutMs) });
  } catch (error) {
    throw new GoogleOAuthError(`Google request failed: ${error instanceof Error ? error.name : "unknown error"}`);
  }
}

async function failure(response: Response, what: string): Promise<GoogleOAuthError> {
  const body = errorBodySchema.safeParse(await response.json().catch(() => null));
  return new GoogleOAuthError(`Google ${what} returned ${response.status}`, response.status, body.success ? body.data.error : undefined);
}

async function postForm(url: string, form: Record<string, string>, what: string, options: GoogleOAuthOptions): Promise<GoogleTokenResponse> {
  const response = await send(
    url,
    { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form).toString() },
    options,
  );
  if (!response.ok) throw await failure(response, what);
  const parsed = googleTokenResponseSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new GoogleOAuthError(`Google ${what} response had an unexpected shape`);
  return parsed.data;
}

/**
 * Trades the one-time code from the callback for tokens. Not retried: a code
 * works once, so a retry after a lost response would fail anyway.
 */
export async function exchangeCode(config: GoogleConfig, code: string, options: GoogleOAuthOptions = {}): Promise<GoogleTokenResponse> {
  return postForm(
    GOOGLE_API.tokenUrl,
    { grant_type: "authorization_code", code, client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.redirectUri },
    "token exchange",
    options,
  );
}

/** A fresh access token from the stored refresh token. "invalid_grant" means the access was revoked in Google. */
export async function refreshAccessToken(config: GoogleConfig, refreshToken: string, options: GoogleOAuthOptions = {}): Promise<GoogleTokenResponse> {
  return postForm(
    GOOGLE_API.tokenUrl,
    { grant_type: "refresh_token", refresh_token: refreshToken, client_id: config.clientId, client_secret: config.clientSecret },
    "token refresh",
    options,
  );
}

/** Which Google account the tokens belong to. */
export async function fetchUserInfo(accessToken: string, options: GoogleOAuthOptions = {}): Promise<GoogleUserInfo> {
  const response = await send(GOOGLE_API.userInfoUrl, { headers: { authorization: `Bearer ${accessToken}` } }, options);
  if (!response.ok) throw await failure(response, "userinfo");
  const parsed = googleUserInfoSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new GoogleOAuthError("Google userinfo response had an unexpected shape");
  return parsed.data;
}

/**
 * Tells Google to stop honouring the grant. Revoking the refresh token ends
 * its access tokens too, so disconnecting in the app cuts access in Google.
 */
export async function revokeToken(token: string, options: GoogleOAuthOptions = {}): Promise<void> {
  const response = await send(
    GOOGLE_API.revokeUrl,
    { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token }).toString() },
    options,
  );
  if (!response.ok) throw await failure(response, "token revoke");
}
