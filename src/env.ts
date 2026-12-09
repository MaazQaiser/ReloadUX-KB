import "server-only";
import { z } from "zod";
import { ASK_RATE_LIMIT, GOOGLE_CALLBACK_PATH, NOTION_CALLBACK_PATH } from "@/lib/constants";

export const logLevelSchema = z.enum(["debug", "info", "warn", "error"]);
export type LogLevel = z.infer<typeof logLevelSchema>;

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: logLevelSchema.default("info"),
  // postgres:// for a real server; pglite:memory or pglite:<dir> for an in-process database (tests, e2e, eval).
  DATABASE_URL: z
    .string()
    .regex(/^(postgres(ql)?:\/\/|pglite:)/, "must start with postgres://, postgresql:// or pglite:"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class EnvError extends Error {
  constructor(readonly problems: string[]) {
    super(`Invalid environment variables:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "EnvError";
  }
}

type EnvSource = Record<string, string | undefined>;

/**
 * Validates environment variables. Problems name the variable but never echo
 * its value, because values are secrets and errors end up in logs.
 */
function parseEnv<T extends z.ZodType>(schema: T, source: EnvSource): z.infer<T> {
  // Treat empty strings as unset so a blank line in .env.local reads as "missing".
  const cleaned = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value !== ""),
  );
  const result = schema.safeParse(cleaned);
  if (!result.success) {
    throw new EnvError(
      result.error.issues.map((issue) => {
        const name = issue.path.join(".") || "environment";
        return issue.code === "invalid_type" ? `${name}: is required` : `${name}: ${issue.message}`;
      }),
    );
  }
  return result.data;
}

export function parseServerEnv(source: EnvSource): ServerEnv {
  return parseEnv(serverEnvSchema, source);
}

let cached: ServerEnv | undefined;

/** Parsed lazily so builds and pages that never touch these values don't need them set. */
export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}

const authEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // Firebase web config: public by design, passed to the sign-in button as props.
    NEXT_PUBLIC_FIREBASE_API_KEY: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().min(1),
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: z.string().regex(/^[a-z0-9-]{4,40}$/, "must be a Firebase project id"),
    // Admin service account: server only. Not needed against the emulator.
    FIREBASE_CLIENT_EMAIL: z.email().optional(),
    // Stored on one line in .env files, with \n for line breaks.
    FIREBASE_PRIVATE_KEY: z
      .string()
      .optional()
      .transform((key) => key?.replace(/\\n/g, "\n")),
    FIREBASE_AUTH_EMULATOR_HOST: z
      .string()
      .regex(/^[\w.-]+:\d+$/, "must be host:port")
      .optional(),
    INITIAL_ADMIN_EMAILS: z
      .string()
      .optional()
      .transform((list) =>
        (list ?? "")
          .split(",")
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean),
      ),
  })
  .refine((env) => env.FIREBASE_AUTH_EMULATOR_HOST || (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY), {
    message: "FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY are required unless FIREBASE_AUTH_EMULATOR_HOST is set",
  })
  .refine((env) => !(env.NODE_ENV === "production" && env.FIREBASE_AUTH_EMULATOR_HOST), {
    message: "FIREBASE_AUTH_EMULATOR_HOST must not be set in production",
  });

export interface AuthConfig {
  web: { apiKey: string; authDomain: string; projectId: string; emulatorHost?: string };
  admin: { projectId: string; clientEmail?: string; privateKey?: string; emulatorHost?: string };
  initialAdminEmails: string[];
}

const AUTH_VARIABLES = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
  "FIREBASE_AUTH_EMULATOR_HOST",
];

/**
 * Returns null when sign-in isn't configured at all, so the app can say so
 * and stay locked. A partial configuration is a mistake, so it throws.
 */
export function parseAuthConfig(source: EnvSource): AuthConfig | null {
  if (!AUTH_VARIABLES.some((name) => source[name])) return null;
  const env = parseEnv(authEnvSchema, source);
  return {
    web: {
      apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      emulatorHost: env.FIREBASE_AUTH_EMULATOR_HOST,
    },
    admin: {
      projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY,
      emulatorHost: env.FIREBASE_AUTH_EMULATOR_HOST,
    },
    initialAdminEmails: env.INITIAL_ADMIN_EMAILS,
  };
}

let cachedAuth: AuthConfig | null | undefined;

export function getAuthConfig(): AuthConfig | null {
  if (cachedAuth === undefined) cachedAuth = parseAuthConfig(process.env);
  return cachedAuth;
}

const notionEnvSchema = z.object({
  NOTION_OAUTH_CLIENT_ID: z.string().trim().min(1),
  NOTION_OAUTH_CLIENT_SECRET: z.string().trim().min(1),
  // AES-256 needs exactly 32 bytes; generate with `openssl rand -base64 32`.
  NOTION_TOKEN_ENCRYPTION_KEY: z
    .string()
    .transform((key) => Buffer.from(key, "base64"))
    .refine((key) => key.length === 32, "must be 32 bytes, base64-encoded (openssl rand -base64 32)"),
  // The redirect URI is built from this, so it must match one registered on the Notion connection.
  APP_URL: z.url({ protocol: /^https?$/ }).transform((url) => url.replace(/\/+$/, "")),
});

export interface NotionConfig {
  clientId: string;
  clientSecret: string;
  encryptionKey: Buffer;
  redirectUri: string;
}

const NOTION_VARIABLES = ["NOTION_OAUTH_CLIENT_ID", "NOTION_OAUTH_CLIENT_SECRET", "NOTION_TOKEN_ENCRYPTION_KEY"];

/**
 * Returns null when the Notion connection isn't set up at all, so Settings can
 * say so. A partial configuration is a mistake, so it throws.
 */
export function parseNotionConfig(source: EnvSource): NotionConfig | null {
  if (!NOTION_VARIABLES.some((name) => source[name]?.trim())) return null;
  const env = parseEnv(notionEnvSchema, source);
  return {
    clientId: env.NOTION_OAUTH_CLIENT_ID,
    clientSecret: env.NOTION_OAUTH_CLIENT_SECRET,
    encryptionKey: env.NOTION_TOKEN_ENCRYPTION_KEY,
    redirectUri: `${env.APP_URL}${NOTION_CALLBACK_PATH}`,
  };
}

let cachedNotion: NotionConfig | null | undefined;

export function getNotionConfig(): NotionConfig | null {
  if (cachedNotion === undefined) cachedNotion = parseNotionConfig(process.env);
  return cachedNotion;
}

const googleEnvSchema = z.object({
  GOOGLE_OAUTH_CLIENT_ID: z.string().trim().min(1),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().trim().min(1),
  // Its own key, so rotating Notion's doesn't force a Google reconnect (or the other way round).
  GOOGLE_TOKEN_ENCRYPTION_KEY: z
    .string()
    .transform((key) => Buffer.from(key, "base64"))
    .refine((key) => key.length === 32, "must be 32 bytes, base64-encoded (openssl rand -base64 32)"),
  // The redirect URI is built from this, so it must match one registered on the Google OAuth client.
  APP_URL: z.url({ protocol: /^https?$/ }).transform((url) => url.replace(/\/+$/, "")),
});

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  encryptionKey: Buffer;
  redirectUri: string;
}

const GOOGLE_VARIABLES = ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET", "GOOGLE_TOKEN_ENCRYPTION_KEY"];

/**
 * Returns null when the Google Sheets connection isn't set up at all, so
 * Settings can say so. A partial configuration is a mistake, so it throws.
 */
export function parseGoogleConfig(source: EnvSource): GoogleConfig | null {
  if (!GOOGLE_VARIABLES.some((name) => source[name]?.trim())) return null;
  const env = parseEnv(googleEnvSchema, source);
  return {
    clientId: env.GOOGLE_OAUTH_CLIENT_ID,
    clientSecret: env.GOOGLE_OAUTH_CLIENT_SECRET,
    encryptionKey: env.GOOGLE_TOKEN_ENCRYPTION_KEY,
    redirectUri: `${env.APP_URL}${GOOGLE_CALLBACK_PATH}`,
  };
}

let cachedGoogle: GoogleConfig | null | undefined;

export function getGoogleConfig(): GoogleConfig | null {
  if (cachedGoogle === undefined) cachedGoogle = parseGoogleConfig(process.env);
  return cachedGoogle;
}

export interface Integrations {
  anthropic: boolean;
  voyage: boolean;
  r2: boolean;
}

const R2_VARIABLES = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET"] as const;

/**
 * Which outside services have credentials, so screens can say "not connected"
 * instead of failing. Presence only: each client validates its own settings
 * when it's wired up.
 */
export function parseIntegrations(source: EnvSource): Integrations {
  const set = (name: string) => Boolean(source[name]?.trim());
  return {
    anthropic: set("ANTHROPIC_API_KEY"),
    voyage: set("VOYAGE_API_KEY"),
    r2: R2_VARIABLES.every(set),
  };
}

export function getIntegrations(): Integrations {
  return parseIntegrations(process.env);
}

const aiEnvSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(20, "looks too short to be an API key").optional(),
  VOYAGE_API_KEY: z.string().min(20, "looks too short to be an API key").optional(),
  ASK_ANSWERS: z.enum(["agent", "preview"]).optional(),
});

export interface AiConfig {
  /** Unset means the Ask screen keeps its preview answers (development without keys, e2e). */
  anthropicApiKey?: string;
  /** Needed for embeddings and reranking; search falls back to keywords without it. */
  voyageApiKey?: string;
  /**
   * "preview" keeps the Ask screen on the preview answers even with a Claude key, for
   * design demos; the eval still uses the agent. Unset means the agent whenever there's a key.
   */
  askAnswers?: "agent" | "preview";
}

export function parseAiConfig(source: EnvSource): AiConfig {
  const env = parseEnv(aiEnvSchema, source);
  return { anthropicApiKey: env.ANTHROPIC_API_KEY, voyageApiKey: env.VOYAGE_API_KEY, ...(env.ASK_ANSWERS && { askAnswers: env.ASK_ANSWERS }) };
}

/** Whether the Ask screen answers with the Claude agent: a key is set and ASK_ANSWERS doesn't ask for the preview. */
export function askUsesAgent(config: AiConfig = getAiConfig()): boolean {
  return Boolean(config.anthropicApiKey) && config.askAnswers !== "preview";
}

let cachedAi: AiConfig | undefined;

export function getAiConfig(): AiConfig {
  cachedAi ??= parseAiConfig(process.env);
  return cachedAi;
}

const askLimitEnvSchema = z.object({
  // Unset in production, so the default holds. The e2e server raises it: its parallel specs share a few test users.
  ASK_RATE_LIMIT_PER_MINUTE: z
    .string()
    .regex(/^[1-9]\d{0,3}$/, "must be a whole number from 1 to 9999")
    .transform(Number)
    .optional(),
});

/** Questions one person can ask per minute on the Ask screen. */
export function parseAskRateLimit(source: EnvSource): number {
  return parseEnv(askLimitEnvSchema, source).ASK_RATE_LIMIT_PER_MINUTE ?? ASK_RATE_LIMIT.perMinute;
}

let cachedAskLimit: number | undefined;

export function getAskRateLimit(): number {
  cachedAskLimit ??= parseAskRateLimit(process.env);
  return cachedAskLimit;
}
