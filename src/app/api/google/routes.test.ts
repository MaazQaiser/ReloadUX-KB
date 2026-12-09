import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GOOGLE_CALLBACK_PATH, GOOGLE_OAUTH_STATE_COOKIE } from "@/lib/constants";
import type { GoogleConnection } from "@/schemas/google";
import type { User } from "@/schemas/user";
import * as auth from "@/server/auth";
import * as service from "@/server/services/google-connection";
import { GET as callback } from "./callback/route";
import { GET as connect } from "./connect/route";

vi.mock("@/server/auth");
vi.mock("@/server/services/google-connection");

const ADMIN = { id: "64b7f0c2a1b2c3d4e5f60799", role: "admin" } as User;
const ORIGIN = "http://localhost:3000";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(auth.requireRole).mockResolvedValue(ADMIN);
});

describe("GET /api/google/connect", () => {
  it("requires an admin before anything else", async () => {
    vi.mocked(auth.requireRole).mockRejectedValue(new Error("redirect:/forbidden"));
    await expect(connect(new NextRequest(`${ORIGIN}/api/google/connect`))).rejects.toThrow("redirect:/forbidden");
    expect(auth.requireRole).toHaveBeenCalledWith("admin");
    expect(service.startGoogleConnection).not.toHaveBeenCalled();
  });

  it("redirects to Google and keeps the state in a short-lived, httpOnly cookie scoped to the callback", async () => {
    vi.mocked(service.startGoogleConnection).mockReturnValue({ ok: true, value: { url: "https://accounts.google.com/o/oauth2/v2/auth?x=1", state: "s1" } });

    const response = await connect(new NextRequest(`${ORIGIN}/api/google/connect`));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://accounts.google.com/o/oauth2/v2/auth?x=1");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`${GOOGLE_OAUTH_STATE_COOKIE}=s1`);
    expect(cookie).toContain(`Path=${GOOGLE_CALLBACK_PATH}`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toContain("Max-Age=600");
  });

  it("ignores a cross-site request instead of starting a flow", async () => {
    const response = await connect(new NextRequest(`${ORIGIN}/api/google/connect`, { headers: { "sec-fetch-site": "cross-site" } }));
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings`);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(service.startGoogleConnection).not.toHaveBeenCalled();
  });

  it("sends the admin back to Settings when Google isn't configured", async () => {
    vi.mocked(service.startGoogleConnection).mockReturnValue({ ok: false, error: "not_configured" });
    const response = await connect(new NextRequest(`${ORIGIN}/api/google/connect`));
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings?google=not_configured`);
  });
});

describe("GET /api/google/callback", () => {
  const request = (query: string) =>
    new NextRequest(`${ORIGIN}${GOOGLE_CALLBACK_PATH}?${query}`, { headers: { cookie: `${GOOGLE_OAUTH_STATE_COOKIE}=s1` } });

  it("requires an admin before anything else", async () => {
    vi.mocked(auth.requireRole).mockRejectedValue(new Error("redirect:/login"));
    await expect(callback(request("code=c1&state=s1"))).rejects.toThrow("redirect:/login");
    expect(service.completeGoogleConnection).not.toHaveBeenCalled();
  });

  it("passes the query and the cookie's state to the service, then clears the cookie", async () => {
    vi.mocked(service.completeGoogleConnection).mockResolvedValue({ ok: true, value: {} as GoogleConnection });

    const response = await callback(request("code=c1&state=s1"));

    expect(service.completeGoogleConnection).toHaveBeenCalledWith(ADMIN, { code: "c1", state: "s1" }, "s1");
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings?google=connected`);
    expect(response.headers.get("set-cookie")).toMatch(new RegExp(`${GOOGLE_OAUTH_STATE_COOKIE}=;.*Path=${GOOGLE_CALLBACK_PATH}`));
  });

  it("reports the failure reason to Settings", async () => {
    vi.mocked(service.completeGoogleConnection).mockResolvedValue({ ok: false, error: "invalid_state" });
    const response = await callback(request("code=c1&state=forged"));
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings?google=invalid_state`);
  });

  it("tells Settings when Sheets access wasn't granted", async () => {
    vi.mocked(service.completeGoogleConnection).mockResolvedValue({ ok: false, error: "missing_scope" });
    const response = await callback(request("code=c1&state=s1&scope=openid"));
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings?google=missing_scope`);
  });
});
