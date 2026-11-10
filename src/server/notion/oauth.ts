import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import type { NotionConfig } from "@/env";
import { notionTokenResponseSchema, type NotionTokenResponse } from "@/schemas/notion";
import { NOTION_API } from "./config";

/** Notion's OAuth endpoints and the API version they're called with (developers.notion.com/reference/create-a-token). */
export const NOTION_OAUTH_CONFIG = {
  authorizeUrl: "https://api.notion.com/v1/oauth/authorize",
  tokenUrl: "https://api.notion.com/v1/oauth/token",
  revokeUrl: "https://api.notion.com/v1/oauth/revoke",
  apiVersion: NOTION_API.version,
  timeoutMs: 15_000,
} as const;

export class NotionOAuthError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "NotionOAuthError";
  }
}

export interface NotionOAuthOptions {
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
}

/** An unguessable value tying Notion's callback to the browser that started the connection. */
export function createOAuthState(): string {
  return randomBytes(32).toString("base64url");
}

/** Compares in constant time, so the expected state can't be guessed byte by byte. */
export function statesMatch(received: string | undefined, expected: string | undefined): boolean {
  if (!received || !expected) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function buildAuthorizeUrl(config: Pick<NotionConfig, "clientId" | "redirectUri">, state: string): string {
  const url = new URL(NOTION_OAUTH_CONFIG.authorizeUrl);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    owner: "user",
    state,
  }).toString();
  return url.toString();
}

async function post(url: string, config: NotionConfig, body: unknown, options: NotionOAuthOptions): Promise<Response> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const credentials = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  try {
    return await fetchImpl(url, {
      method: "POST",
      headers: {
        authorization: `Basic ${credentials}`,
        "content-type": "application/json",
        "notion-version": NOTION_OAUTH_CONFIG.apiVersion,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(NOTION_OAUTH_CONFIG.timeoutMs),
    });
  } catch (error) {
    throw new NotionOAuthError(`Notion request failed: ${error instanceof Error ? error.name : "unknown error"}`);
  }
}

/**
 * Trades the one-time code from the callback for tokens. Not retried: a code
 * works once, so a retry after a lost response would fail anyway.
 */
export async function exchangeCode(config: NotionConfig, code: string, options: NotionOAuthOptions = {}): Promise<NotionTokenResponse> {
  const response = await post(
    NOTION_OAUTH_CONFIG.tokenUrl,
    config,
    { grant_type: "authorization_code", code, redirect_uri: config.redirectUri },
    options,
  );
  // The body can carry tokens or echo the code, so only the status reaches errors and logs.
  if (!response.ok) throw new NotionOAuthError(`Notion token exchange returned ${response.status}`, response.status);
  const parsed = notionTokenResponseSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new NotionOAuthError("Notion token response had an unexpected shape");
  return parsed.data;
}

/** Tells Notion to stop honouring a token, so disconnecting in the app cuts access in Notion too. */
export async function revokeToken(config: NotionConfig, token: string, options: NotionOAuthOptions = {}): Promise<void> {
  const response = await post(NOTION_OAUTH_CONFIG.revokeUrl, config, { token }, options);
  if (!response.ok) throw new NotionOAuthError(`Notion token revoke returned ${response.status}`, response.status);
}
