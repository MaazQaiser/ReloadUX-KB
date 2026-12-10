import { describe, expect, it } from "vitest";
import { ASK_RATE_LIMIT } from "@/lib/constants";
import { askUsesAgent, EnvError, parseAiConfig, parseAskRateLimit, parseAuthConfig, parseGoogleConfig, parseIntegrations, parseNotionConfig, parseServerEnv } from "./env";

const valid = {
  DATABASE_URL: "postgres://reloadux:s3cret@127.0.0.1:5433/reloadux",
};

function problemsFor(source: Record<string, string | undefined>): string[] {
  try {
    parseServerEnv(source);
  } catch (error) {
    if (error instanceof EnvError) return error.problems;
    throw error;
  }
  throw new Error("expected parseServerEnv to throw");
}

describe("parseServerEnv", () => {
  it("parses valid values and applies defaults", () => {
    expect(parseServerEnv(valid)).toEqual({
      ...valid,
      NODE_ENV: "development",
      LOG_LEVEL: "info",
    });
  });

  it("reports every missing required variable", () => {
    expect(problemsFor({})).toEqual(["DATABASE_URL: is required"]);
  });

  it("treats empty strings as missing", () => {
    expect(problemsFor({ ...valid, DATABASE_URL: "" })).toEqual(["DATABASE_URL: is required"]);
  });

  it("rejects a malformed connection string without echoing it", () => {
    const secret = "mysql://admin:hunter2@db.example.com";
    const error = (() => {
      try {
        parseServerEnv({ ...valid, DATABASE_URL: secret });
      } catch (caught) {
        return caught;
      }
    })();

    expect(error).toBeInstanceOf(EnvError);
    expect(String(error)).toContain("DATABASE_URL: must start with postgres://");
    expect(String(error)).not.toContain("hunter2");
  });

  it("rejects an unknown log level", () => {
    expect(problemsFor({ ...valid, LOG_LEVEL: "verbose" })).toHaveLength(1);
  });

  it("ignores unrelated variables", () => {
    expect(parseServerEnv({ ...valid, PATH: "/usr/bin" })).not.toHaveProperty("PATH");
  });
});

describe("parseAuthConfig", () => {
  const web = {
    NEXT_PUBLIC_FIREBASE_API_KEY: "web-key",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "reloadux-kb.firebaseapp.com",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "reloadux-kb",
  };
  const admin = {
    FIREBASE_CLIENT_EMAIL: "firebase-adminsdk@reloadux-kb.iam.gserviceaccount.com",
    FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n",
  };

  it("returns null when nothing is configured, so the app stays locked", () => {
    expect(parseAuthConfig({ DATABASE_URL: "postgres://x" })).toBeNull();
  });

  it("parses a full configuration and restores line breaks in the key", () => {
    const config = parseAuthConfig({ ...web, ...admin, INITIAL_ADMIN_EMAILS: " Sara@reloadux.com, ali@reloadux.com " });

    expect(config?.web).toEqual({ apiKey: "web-key", authDomain: "reloadux-kb.firebaseapp.com", projectId: "reloadux-kb" });
    expect(config?.admin.privateKey).toBe("-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n");
    expect(config?.initialAdminEmails).toEqual(["sara@reloadux.com", "ali@reloadux.com"]);
  });

  it("throws on a partial configuration without echoing secrets", () => {
    expect(() => parseAuthConfig({ ...web })).toThrow(/FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY are required/);
    expect(() => parseAuthConfig({ FIREBASE_PRIVATE_KEY: "super-secret" })).toThrow(EnvError);
    try {
      parseAuthConfig({ FIREBASE_PRIVATE_KEY: "super-secret" });
    } catch (error) {
      expect(String(error)).not.toContain("super-secret");
    }
  });

  it("accepts the emulator without admin credentials", () => {
    const config = parseAuthConfig({ ...web, FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" });
    expect(config?.admin).toEqual({ projectId: "reloadux-kb", emulatorHost: "127.0.0.1:9099" });
    expect(config?.web.emulatorHost).toBe("127.0.0.1:9099");
  });

  it("refuses the emulator in production", () => {
    expect(() =>
      parseAuthConfig({ ...web, FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099", NODE_ENV: "production" }),
    ).toThrow(/must not be set in production/);
  });
});

describe("parseIntegrations", () => {
  it("reports each service as connected only when all its keys are set", () => {
    expect(parseIntegrations({})).toEqual({ anthropic: false, voyage: false, r2: false });
    expect(
      parseIntegrations({
        ANTHROPIC_API_KEY: "a",
        VOYAGE_API_KEY: " ",
        R2_ACCOUNT_ID: "x",
        R2_ACCESS_KEY_ID: "x",
        R2_SECRET_ACCESS_KEY: "x",
      }),
    ).toEqual({ anthropic: true, voyage: false, r2: false });
  });
});

describe("parseAiConfig", () => {
  it("treats missing or blank keys as not configured", () => {
    expect(parseAiConfig({})).toEqual({ anthropicApiKey: undefined, voyageApiKey: undefined });
    expect(parseAiConfig({ ANTHROPIC_API_KEY: "", VOYAGE_API_KEY: "" })).toEqual({ anthropicApiKey: undefined, voyageApiKey: undefined });
  });

  it("returns the keys when set", () => {
    const keys = { ANTHROPIC_API_KEY: "sk-ant-test-0123456789abcdef", VOYAGE_API_KEY: "pa-test-0123456789abcdef" };
    expect(parseAiConfig(keys)).toEqual({ anthropicApiKey: keys.ANTHROPIC_API_KEY, voyageApiKey: keys.VOYAGE_API_KEY });
  });

  it("answers with the agent only with a key, unless ASK_ANSWERS asks for the preview", () => {
    const key = { ANTHROPIC_API_KEY: "sk-ant-test-0123456789abcdef" };
    expect(askUsesAgent(parseAiConfig({}))).toBe(false);
    expect(askUsesAgent(parseAiConfig(key))).toBe(true);
    expect(askUsesAgent(parseAiConfig({ ...key, ASK_ANSWERS: "agent" }))).toBe(true);
    expect(askUsesAgent(parseAiConfig({ ...key, ASK_ANSWERS: "preview" }))).toBe(false);
    expect(() => parseAiConfig({ ...key, ASK_ANSWERS: "claude" })).toThrow(/ASK_ANSWERS/);
  });

  it("names a malformed key without echoing it", () => {
    const failure = () => parseAiConfig({ ANTHROPIC_API_KEY: "short-secret" });
    expect(failure).toThrow(EnvError);
    expect(failure).toThrow(/ANTHROPIC_API_KEY/);
    expect(failure).not.toThrow(/short-secret/);
  });
});

describe("parseNotionConfig", () => {
  const key = Buffer.alloc(32, 7).toString("base64");
  const notion = {
    NOTION_OAUTH_CLIENT_ID: "client-123",
    NOTION_OAUTH_CLIENT_SECRET: "secret-value-456",
    NOTION_TOKEN_ENCRYPTION_KEY: key,
    APP_URL: "http://localhost:3000/",
  };

  it("is not configured when no Notion variable is set", () => {
    expect(parseNotionConfig({})).toBeNull();
    expect(parseNotionConfig({ NOTION_OAUTH_CLIENT_ID: "", APP_URL: "http://localhost:3000" })).toBeNull();
  });

  it("builds the redirect URI from APP_URL and decodes the key", () => {
    const config = parseNotionConfig(notion);
    expect(config).toMatchObject({ clientId: "client-123", redirectUri: "http://localhost:3000/api/notion/callback" });
    expect(config?.encryptionKey.length).toBe(32);
  });

  it("throws on a partial setup, naming what's missing without echoing secrets", () => {
    const failure = () => parseNotionConfig({ ...notion, NOTION_OAUTH_CLIENT_SECRET: "", APP_URL: undefined });
    expect(failure).toThrow(EnvError);
    expect(failure).toThrow(/NOTION_OAUTH_CLIENT_SECRET: is required/);
    expect(failure).toThrow(/APP_URL: is required/);
  });

  it("refuses an encryption key that isn't 32 bytes", () => {
    const failure = () => parseNotionConfig({ ...notion, NOTION_TOKEN_ENCRYPTION_KEY: Buffer.alloc(16).toString("base64") });
    expect(failure).toThrow(/NOTION_TOKEN_ENCRYPTION_KEY: must be 32 bytes/);
  });
});

describe("parseGoogleConfig", () => {
  const key = Buffer.alloc(32, 9).toString("base64");
  const google = {
    GOOGLE_OAUTH_CLIENT_ID: "123-abc.apps.googleusercontent.com",
    GOOGLE_OAUTH_CLIENT_SECRET: "secret-value-789",
    GOOGLE_TOKEN_ENCRYPTION_KEY: key,
    APP_URL: "http://localhost:3000/",
  };

  it("is not configured when no Google variable is set, even with APP_URL for Notion", () => {
    expect(parseGoogleConfig({})).toBeNull();
    expect(parseGoogleConfig({ GOOGLE_OAUTH_CLIENT_ID: "", APP_URL: "http://localhost:3000" })).toBeNull();
  });

  it("builds the redirect URI from APP_URL and decodes the key", () => {
    const config = parseGoogleConfig(google);
    expect(config).toMatchObject({ clientId: "123-abc.apps.googleusercontent.com", redirectUri: "http://localhost:3000/api/google/callback" });
    expect(config?.encryptionKey.length).toBe(32);
  });

  it("throws on a partial setup, naming what's missing without echoing secrets", () => {
    const failure = () => parseGoogleConfig({ ...google, GOOGLE_OAUTH_CLIENT_SECRET: "", APP_URL: undefined });
    expect(failure).toThrow(EnvError);
    expect(failure).toThrow(/GOOGLE_OAUTH_CLIENT_SECRET: is required/);
    expect(failure).toThrow(/APP_URL: is required/);
    expect(failure).not.toThrow(/123-abc/);
  });

  it("refuses an encryption key that isn't 32 bytes", () => {
    const failure = () => parseGoogleConfig({ ...google, GOOGLE_TOKEN_ENCRYPTION_KEY: Buffer.alloc(16).toString("base64") });
    expect(failure).toThrow(/GOOGLE_TOKEN_ENCRYPTION_KEY: must be 32 bytes/);
  });
});

describe("parseAskRateLimit", () => {
  it("keeps the default unless a test server raises it", () => {
    expect(parseAskRateLimit({})).toBe(ASK_RATE_LIMIT.perMinute);
    expect(parseAskRateLimit({ ASK_RATE_LIMIT_PER_MINUTE: "" })).toBe(ASK_RATE_LIMIT.perMinute);
    expect(parseAskRateLimit({ ASK_RATE_LIMIT_PER_MINUTE: "600" })).toBe(600);
  });

  it("refuses anything but a whole number from 1 to 9999", () => {
    for (const value of ["0", "-5", "1.5", "lots", "10000"]) {
      expect(() => parseAskRateLimit({ ASK_RATE_LIMIT_PER_MINUTE: value })).toThrow(/ASK_RATE_LIMIT_PER_MINUTE: must be a whole number/);
    }
  });
});
