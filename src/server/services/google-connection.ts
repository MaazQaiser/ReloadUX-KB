import "server-only";
import { EnvError, getGoogleConfig, type GoogleConfig } from "@/env";
import { err, ok, type Result } from "@/lib/result";
import { googleCallbackQuerySchema, type GoogleConnection } from "@/schemas/google";
import type { User } from "@/schemas/user";
import { decryptSecret, encryptSecret } from "@/server/crypto/secret-box";
import { GOOGLE_API } from "@/server/google/config";
import {
  buildAuthorizeUrl,
  createOAuthState,
  exchangeCode,
  fetchUserInfo,
  GoogleOAuthError,
  grantsSheets,
  refreshAccessToken,
  revokeToken,
  statesMatch,
  type GoogleOAuthOptions,
} from "@/server/google/oauth";
import { logger } from "@/server/logger";
import {
  disconnectGoogleConnection,
  findActiveGoogleRefreshToken,
  findActiveGoogleTokens,
  listActiveGoogleConnections,
  saveGoogleConnection,
  updateGoogleAccessToken,
} from "@/server/repositories/google-connections";

const log = logger.child({ module: "google" });

export type StartGoogleError = "not_configured";
export type CompleteGoogleError = "not_configured" | "denied" | "invalid_state" | "missing_scope" | "failed";
export type DisconnectGoogleError = "not_configured" | "not_found" | "revoke_failed";
/** "reconnect_needed": Google no longer honours the refresh token (revoked, or the password changed). */
export type GoogleTokenError = "not_configured" | "not_connected" | "reconnect_needed";

export interface GoogleStatus {
  configured: boolean;
  /** Variable names and what's wrong with them (never their values), when the setup is half done. */
  setupProblems: string[];
  connections: GoogleConnection[];
}

/**
 * The Google settings, or null with the reasons. A half-finished setup is
 * reported here instead of thrown, so it can't take the rest of Settings down.
 */
function loadConfig(): { config: GoogleConfig | null; problems: string[] } {
  try {
    return { config: getGoogleConfig(), problems: [] };
  } catch (error) {
    if (!(error instanceof EnvError)) throw error;
    log.error("google is misconfigured", { problems: error.problems });
    return { config: null, problems: error.problems };
  }
}

const expiryFrom = (expiresInSeconds: number, now: Date) => new Date(now.getTime() + expiresInSeconds * 1000);

/** Where to send the admin in Google, plus the state the callback must bring back. */
export function startGoogleConnection(): Result<{ url: string; state: string }, StartGoogleError> {
  const { config } = loadConfig();
  if (!config) return err("not_configured");
  const state = createOAuthState();
  return ok({ url: buildAuthorizeUrl(config, state), state });
}

/** Best effort: a grant we're not keeping shouldn't stay alive in Google either. */
async function dropGrant(token: string, options: GoogleOAuthOptions): Promise<void> {
  try {
    await revokeToken(token, options);
  } catch (error) {
    log.warn("couldn't revoke an unused google grant", { error });
  }
}

/**
 * Finishes the OAuth flow: checks the state against the one this browser was
 * given, trades the code for tokens, checks Sheets access was granted, finds
 * out which account it is and stores the tokens encrypted.
 */
export async function completeGoogleConnection(
  admin: User,
  query: Record<string, string | undefined>,
  expectedState: string | undefined,
  options: GoogleOAuthOptions = {},
): Promise<Result<GoogleConnection, CompleteGoogleError>> {
  const { config } = loadConfig();
  if (!config) return err("not_configured");

  const params = googleCallbackQuerySchema.safeParse(query);
  // State first: an unverified callback isn't trusted for anything, not even "the admin cancelled".
  if (!params.success || !statesMatch(params.data.state, expectedState)) {
    log.warn("google callback refused: state mismatch", { userId: admin.id });
    return err("invalid_state");
  }
  if (params.data.error || !params.data.code) {
    log.info("google connection cancelled", { userId: admin.id, reason: params.data.error ?? "no code" });
    return err("denied");
  }

  try {
    const tokens = await exchangeCode(config, params.data.code, options);
    if (!grantsSheets(tokens.scope)) {
      log.info("google connection refused: sheets access not granted", { userId: admin.id });
      await dropGrant(tokens.refresh_token ?? tokens.access_token, options);
      return err("missing_scope");
    }
    if (!tokens.refresh_token) {
      // prompt=consent should always bring one; without it the connection would die within the hour.
      log.error("google returned no refresh token", { userId: admin.id });
      await dropGrant(tokens.access_token, options);
      return err("failed");
    }
    const account = await fetchUserInfo(tokens.access_token, options);
    const connection = await saveGoogleConnection({
      google_account_id: account.sub,
      email: account.email.toLowerCase(),
      scope: tokens.scope,
      access_token_encrypted: encryptSecret(tokens.access_token, config.encryptionKey),
      access_token_expires_at: expiryFrom(tokens.expires_in, new Date()),
      refresh_token_encrypted: encryptSecret(tokens.refresh_token, config.encryptionKey),
      connected_by: admin.id,
    });
    log.info("google account connected", { userId: admin.id, connectionId: connection.id });
    return ok(connection);
  } catch (error) {
    log.error("google connection failed", { userId: admin.id, error });
    return err("failed");
  }
}

export async function getGoogleStatus(): Promise<GoogleStatus> {
  const { config, problems } = loadConfig();
  return { configured: config !== null, setupProblems: problems, connections: config ? await listActiveGoogleConnections() : [] };
}

/** Google refused the token itself (400 invalid_token): it's already dead, so there is nothing left to revoke. */
function tokenAlreadyInvalid(error: unknown): boolean {
  return error instanceof GoogleOAuthError && error.status === 400;
}

/**
 * Revokes the grant in Google, then forgets it here. If Google can't be
 * reached, nothing changes, so the admin can retry: erasing our only copy
 * of a token Google still honours would leave access open with no way to cut it.
 */
export async function disconnectGoogle(
  admin: User,
  connectionId: string,
  options: GoogleOAuthOptions = {},
): Promise<Result<void, DisconnectGoogleError>> {
  const { config } = loadConfig();
  if (!config) return err("not_configured");

  const sealed = await findActiveGoogleRefreshToken(connectionId);
  if (sealed === null) return err("not_found");
  try {
    await revokeToken(decryptSecret(sealed, config.encryptionKey), options);
  } catch (error) {
    if (!tokenAlreadyInvalid(error)) {
      log.error("google token revoke failed; connection kept", { userId: admin.id, connectionId, error });
      return err("revoke_failed");
    }
    log.info("google token was already invalid", { userId: admin.id, connectionId });
  }

  if (!(await disconnectGoogleConnection(connectionId, admin.id))) return err("not_found");
  log.info("google account disconnected", { userId: admin.id, connectionId });
  return ok(undefined);
}

/**
 * The access token the import reads Sheets with (the named connection's, or
 * the oldest one's), refreshed when it's about to expire. Server-only, never
 * logged or returned to a client.
 */
export async function getGoogleAccessToken(
  actor: string,
  options: GoogleOAuthOptions & { now?: () => Date; connectionId?: string } = {},
): Promise<Result<string, GoogleTokenError>> {
  const { config } = loadConfig();
  if (!config) return err("not_configured");
  const sealed = await findActiveGoogleTokens(options.connectionId);
  if (!sealed) return err("not_connected");

  const now = (options.now ?? (() => new Date()))();
  if (sealed.accessToken && sealed.expiresAt && sealed.expiresAt.getTime() - GOOGLE_API.refreshMarginMs > now.getTime()) {
    return ok(decryptSecret(sealed.accessToken, config.encryptionKey));
  }

  try {
    const fresh = await refreshAccessToken(config, decryptSecret(sealed.refreshToken, config.encryptionKey), options);
    await updateGoogleAccessToken(sealed.id, encryptSecret(fresh.access_token, config.encryptionKey), expiryFrom(fresh.expires_in, now), actor);
    return ok(fresh.access_token);
  } catch (error) {
    if (error instanceof GoogleOAuthError && error.code === "invalid_grant") {
      log.warn("google refresh token no longer valid; an admin must reconnect", { connectionId: sealed.id });
      return err("reconnect_needed");
    }
    throw error;
  }
}
