import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GOOGLE_CALLBACK_PATH, NOTION_CALLBACK_PATH, SESSION_COOKIE_NAME } from "@/lib/constants";
import { proxy } from "./proxy";

const ORIGIN = "http://localhost:3000";

describe("proxy", () => {
  it("lets requests with a session cookie through", () => {
    const response = proxy(new NextRequest(`${ORIGIN}/projects`, { headers: { cookie: `${SESSION_COOKIE_NAME}=x` } }));
    expect(response.headers.get("location")).toBeNull();
  });

  it("sends signed-out visitors to sign in, remembering where they were going", () => {
    const location = proxy(new NextRequest(`${ORIGIN}/projects?industry=fintech`)).headers.get("location") ?? "";
    expect(new URL(location).searchParams.get("next")).toBe("/projects?industry=fintech");
  });

  it("never copies the Notion callback's one-time code into the login URL", () => {
    const location = proxy(new NextRequest(`${ORIGIN}${NOTION_CALLBACK_PATH}?code=secret-code&state=s1`)).headers.get("location") ?? "";
    expect(location).not.toContain("secret-code");
    expect(new URL(location).searchParams.get("next")).toBe("/settings");
  });

  it("never copies the Google callback's one-time code into the login URL", () => {
    const location = proxy(new NextRequest(`${ORIGIN}${GOOGLE_CALLBACK_PATH}?code=4/secret-code&state=s1&scope=openid`)).headers.get("location") ?? "";
    expect(location).not.toContain("secret-code");
    expect(new URL(location).searchParams.get("next")).toBe("/settings");
  });
});
