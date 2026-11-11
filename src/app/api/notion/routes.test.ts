import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NOTION_CALLBACK_PATH, NOTION_OAUTH_STATE_COOKIE } from "@/lib/constants";
import type { NotionConnection } from "@/schemas/notion";
import type { User } from "@/schemas/user";
import * as auth from "@/server/auth";
import * as service from "@/server/services/notion-connection";
import { GET as callback } from "./callback/route";
import { GET as connect } from "./connect/route";

vi.mock("@/server/auth");
vi.mock("@/server/services/notion-connection");

const ADMIN = { id: "64b7f0c2a1b2c3d4e5f60799", role: "admin" } as User;
const ORIGIN = "http://localhost:3000";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(auth.requireRole).mockResolvedValue(ADMIN);
});

describe("GET /api/notion/connect", () => {
  it("requires an admin before anything else", async () => {
    vi.mocked(auth.requireRole).mockRejectedValue(new Error("redirect:/forbidden"));
    await expect(connect(new NextRequest(`${ORIGIN}/api/notion/connect`))).rejects.toThrow("redirect:/forbidden");
    expect(auth.requireRole).toHaveBeenCalledWith("admin");
    expect(service.startNotionConnection).not.toHaveBeenCalled();
  });

  it("redirects to Notion and keeps the state in a short-lived, httpOnly cookie scoped to the callback", async () => {
    vi.mocked(service.startNotionConnection).mockReturnValue({ ok: true, value: { url: "https://api.notion.com/v1/oauth/authorize?x=1", state: "s1" } });

    const response = await connect(new NextRequest(`${ORIGIN}/api/notion/connect`));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://api.notion.com/v1/oauth/authorize?x=1");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`${NOTION_OAUTH_STATE_COOKIE}=s1`);
    expect(cookie).toContain(`Path=${NOTION_CALLBACK_PATH}`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toContain("Max-Age=600");
  });

  it("ignores a cross-site request instead of starting a flow", async () => {
    const response = await connect(new NextRequest(`${ORIGIN}/api/notion/connect`, { headers: { "sec-fetch-site": "cross-site" } }));
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings`);
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(service.startNotionConnection).not.toHaveBeenCalled();
  });

  it("sends the admin back to Settings when Notion isn't configured", async () => {
    vi.mocked(service.startNotionConnection).mockReturnValue({ ok: false, error: "not_configured" });
    const response = await connect(new NextRequest(`${ORIGIN}/api/notion/connect`));
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings?notion=not_configured`);
  });
});

describe("GET /api/notion/callback", () => {
  const request = (query: string) =>
    new NextRequest(`${ORIGIN}${NOTION_CALLBACK_PATH}?${query}`, { headers: { cookie: `${NOTION_OAUTH_STATE_COOKIE}=s1` } });

  it("requires an admin before anything else", async () => {
    vi.mocked(auth.requireRole).mockRejectedValue(new Error("redirect:/login"));
    await expect(callback(request("code=c1&state=s1"))).rejects.toThrow("redirect:/login");
    expect(service.completeNotionConnection).not.toHaveBeenCalled();
  });

  it("passes the query and the cookie's state to the service, then clears the cookie", async () => {
    vi.mocked(service.completeNotionConnection).mockResolvedValue({ ok: true, value: {} as NotionConnection });

    const response = await callback(request("code=c1&state=s1"));

    expect(service.completeNotionConnection).toHaveBeenCalledWith(ADMIN, { code: "c1", state: "s1" }, "s1");
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings?notion=connected`);
    expect(response.headers.get("set-cookie")).toMatch(new RegExp(`${NOTION_OAUTH_STATE_COOKIE}=;.*Path=${NOTION_CALLBACK_PATH}`));
  });

  it("reports the failure reason to Settings", async () => {
    vi.mocked(service.completeNotionConnection).mockResolvedValue({ ok: false, error: "invalid_state" });
    const response = await callback(request("code=c1&state=forged"));
    expect(response.headers.get("location")).toBe(`${ORIGIN}/settings?notion=invalid_state`);
  });
});
