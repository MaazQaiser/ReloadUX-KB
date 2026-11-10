import "server-only";
import { EnvError, getNotionConfig, type NotionConfig } from "@/env";
import { err, ok, type Result } from "@/lib/result";
import { notionCallbackQuerySchema, type NotionConnection } from "@/schemas/notion";
import type { User } from "@/schemas/user";
import { decryptSecret, encryptSecret } from "@/server/crypto/secret-box";
import { logger } from "@/server/logger";
import {
  buildAuthorizeUrl,
  createOAuthState,
  exchangeCode,
  NotionOAuthError,
  revokeToken,
  statesMatch,
  type NotionOAuthOptions,
} from "@/server/notion/oauth";
import {
  disconnectNotionConnection,
  findActiveNotionAccessToken,
  findFirstActiveNotionAccessToken,
  listActiveNotionConnections,
  saveNotionConnection,
} from "@/server/repositories/notion-connections";

const log = logger.child({ module: "notion" });

export type StartNotionError = "not_configured";
export type CompleteNotionError = "not_configured" | "denied" | "invalid_state" | "failed";
export type DisconnectNotionError = "not_configured" | "not_found" | "revoke_failed";

export interface NotionStatus {
  configured: boolean;
  /** Variable names and what's wrong with them (never their values), when the setup is half done. */
  setupProblems: string[];
  connections: NotionConnection[];
}

/**
 * The Notion settings, or null with the reasons. A half-finished setup is
 * reported here instead of thrown, so it can't take the rest of Settings down.
 */
function loadConfig(): { config: NotionConfig | null; problems: string[] } {
  try {
    return { config: getNotionConfig(), problems: [] };
  } catch (error) {
    if (!(error instanceof EnvError)) throw error;
    log.error("notion is misconfigured", { problems: error.problems });
    return { config: null, problems: error.problems };
  }
}

/** Where to send the admin in Notion, plus the state the callback must bring back. */
export function startNotionConnection(): Result<{ url: string; state: string }, StartNotionError> {
  const { config } = loadConfig();
  if (!config) return err("not_configured");
  const state = createOAuthState();
  return ok({ url: buildAuthorizeUrl(config, state), state });
}

/**
 * Finishes the OAuth flow: checks the state against the one this browser was
 * given, trades the code for tokens and stores them encrypted.
 */
export async function completeNotionConnection(
  admin: User,
  query: Record<string, string | undefined>,
  expectedState: string | undefined,
  options: NotionOAuthOptions = {},
): Promise<Result<NotionConnection, CompleteNotionError>> {
  const { config } = loadConfig();
  if (!config) return err("not_configured");

  const params = notionCallbackQuerySchema.safeParse(query);
  // State first: an unverified callback isn't trusted for anything, not even "the admin cancelled".
  if (!params.success || !statesMatch(params.data.state, expectedState)) {
    log.warn("notion callback refused: state mismatch", { userId: admin.id });
    return err("invalid_state");
  }
  if (params.data.error || !params.data.code) {
    log.info("notion connection cancelled", { userId: admin.id, reason: params.data.error ?? "no code" });
    return err("denied");
  }

  try {
    const tokens = await exchangeCode(config, params.data.code, options);
    const connection = await saveNotionConnection({
      workspace_id: tokens.workspace_id,
      workspace_name: tokens.workspace_name,
      workspace_icon: tokens.workspace_icon,
      bot_id: tokens.bot_id,
      access_token_encrypted: encryptSecret(tokens.access_token, config.encryptionKey),
      refresh_token_encrypted: tokens.refresh_token ? encryptSecret(tokens.refresh_token, config.encryptionKey) : null,
      connected_by: admin.id,
    });
    log.info("notion workspace connected", { userId: admin.id, workspaceId: connection.workspace_id });
    return ok(connection);
  } catch (error) {
    log.error("notion connection failed", { userId: admin.id, error });
    return err("failed");
  }
}

export async function getNotionStatus(): Promise<NotionStatus> {
  const { config, problems } = loadConfig();
  return { configured: config !== null, setupProblems: problems, connections: config ? await listActiveNotionConnections() : [] };
}

/**
 * Notion refused the token itself (4xx): it's already dead, e.g. the app was
 * removed in Notion, so there is nothing left to revoke.
 */
function tokenAlreadyInvalid(error: unknown): boolean {
  return error instanceof NotionOAuthError && error.status !== undefined && error.status >= 400 && error.status < 500;
}

/**
 * Revokes the token in Notion, then forgets it here. If Notion can't be
 * reached, nothing changes, so the admin can retry: erasing our only copy
 * of a token Notion still honours would leave access open with no way to cut it.
 */
export async function disconnectNotion(
  admin: User,
  connectionId: string,
  options: NotionOAuthOptions = {},
): Promise<Result<void, DisconnectNotionError>> {
  const { config } = loadConfig();
  if (!config) return err("not_configured");

  const sealed = await findActiveNotionAccessToken(connectionId);
  if (sealed === null) return err("not_found");
  try {
    await revokeToken(config, decryptSecret(sealed, config.encryptionKey), options);
  } catch (error) {
    if (!tokenAlreadyInvalid(error)) {
      log.error("notion token revoke failed; connection kept", { userId: admin.id, connectionId, error });
      return err("revoke_failed");
    }
    log.info("notion token was already invalid", { userId: admin.id, connectionId });
  }

  if (!(await disconnectNotionConnection(connectionId, admin.id))) return err("not_found");
  log.info("notion workspace disconnected", { userId: admin.id, connectionId });
  return ok(undefined);
}

export type NotionTokenError = "not_configured" | "not_connected";

/** The token the import reads Notion with; server-only, never logged or returned to a client. */
export async function getNotionAccessToken(): Promise<Result<string, NotionTokenError>> {
  const { config } = loadConfig();
  if (!config) return err("not_configured");
  const sealed = await findFirstActiveNotionAccessToken();
  if (sealed === null) return err("not_connected");
  return ok(decryptSecret(sealed, config.encryptionKey));
}
