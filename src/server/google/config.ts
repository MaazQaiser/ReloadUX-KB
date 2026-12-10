import "server-only";

/** Google's OAuth and Sheets endpoints and the import's limits, in one place (CLAUDE.md: limits come from config). */
export const GOOGLE_API = {
  authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenUrl: "https://oauth2.googleapis.com/token",
  revokeUrl: "https://oauth2.googleapis.com/revoke",
  userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
  sheetsBaseUrl: "https://sheets.googleapis.com/v4",
  /** Read-only Sheets, plus who the account is. Never Drive: the app only needs the cells. */
  sheetsScope: "https://www.googleapis.com/auth/spreadsheets.readonly",
  identityScopes: ["openid", "email"],
  timeoutMs: 20_000,
  maxRetries: 4,
  /** Refresh an access token this long before Google says it expires, so a request never starts on a dying one. */
  refreshMarginMs: 60_000,
} as const;
