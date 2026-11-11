import { NextResponse, type NextRequest } from "next/server";
import { NOTION_CALLBACK_PATH, NOTION_OAUTH_STATE_COOKIE, NOTION_OAUTH_STATE_MAX_AGE_SECONDS } from "@/lib/constants";
import { requireRole } from "@/server/auth";
import { startNotionConnection } from "@/server/services/notion-connection";

/** Sends an admin to Notion to pick the pages the app may read. Notion returns them to /api/notion/callback. */
export async function GET(request: NextRequest) {
  await requireRole("admin");
  // Only a click inside the app (or a typed URL) may start a flow; a cross-site request would overwrite the state cookie.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return NextResponse.redirect(new URL("/settings", request.url));
  }
  const result = startNotionConnection();
  if (!result.ok) return NextResponse.redirect(new URL(`/settings?notion=${result.error}`, request.url));

  const response = NextResponse.redirect(result.value.url);
  response.cookies.set(NOTION_OAUTH_STATE_COOKIE, result.value.state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax, not strict: the callback is a top-level navigation from notion.com and must carry it.
    sameSite: "lax",
    path: NOTION_CALLBACK_PATH,
    maxAge: NOTION_OAUTH_STATE_MAX_AGE_SECONDS,
  });
  return response;
}
