import { NextResponse, type NextRequest } from "next/server";
import { GOOGLE_CALLBACK_PATH, GOOGLE_OAUTH_STATE_COOKIE, type GoogleConnectOutcome } from "@/lib/constants";
import { requireRole } from "@/server/auth";
import { completeGoogleConnection } from "@/server/services/google-connection";

/** Where Google returns the admin after they approve or cancel; the outcome is shown on Settings. */
export async function GET(request: NextRequest) {
  const admin = await requireRole("admin");
  const expectedState = request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;
  const result = await completeGoogleConnection(admin, Object.fromEntries(request.nextUrl.searchParams), expectedState);

  const outcome: GoogleConnectOutcome = result.ok ? "connected" : result.error;
  const response = NextResponse.redirect(new URL(`/settings?google=${outcome}`, request.url));
  // One use only, whatever the outcome.
  response.cookies.delete({ name: GOOGLE_OAUTH_STATE_COOKIE, path: GOOGLE_CALLBACK_PATH });
  return response;
}
