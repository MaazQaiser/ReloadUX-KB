import { NextResponse, type NextRequest } from "next/server";
import { NOTION_CALLBACK_PATH, NOTION_OAUTH_STATE_COOKIE, type NotionConnectOutcome } from "@/lib/constants";
import { requireRole } from "@/server/auth";
import { completeNotionConnection } from "@/server/services/notion-connection";

/** Where Notion returns the admin after they approve or cancel; the outcome is shown on Settings. */
export async function GET(request: NextRequest) {
  const admin = await requireRole("admin");
  const expectedState = request.cookies.get(NOTION_OAUTH_STATE_COOKIE)?.value;
  const result = await completeNotionConnection(admin, Object.fromEntries(request.nextUrl.searchParams), expectedState);

  const outcome: NotionConnectOutcome = result.ok ? "connected" : result.error;
  const response = NextResponse.redirect(new URL(`/settings?notion=${outcome}`, request.url));
  // One use only, whatever the outcome.
  response.cookies.delete({ name: NOTION_OAUTH_STATE_COOKIE, path: NOTION_CALLBACK_PATH });
  return response;
}
