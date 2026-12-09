import { NextResponse, type NextRequest } from "next/server";
import { GOOGLE_CALLBACK_PATH, GOOGLE_OAUTH_STATE_COOKIE, GOOGLE_OAUTH_STATE_MAX_AGE_SECONDS } from "@/lib/constants";
import { requireRole } from "@/server/auth";
import { startGoogleConnection } from "@/server/services/google-connection";

/** Sends an admin to Google to grant read-only Sheets access. Google returns them to /api/google/callback. */
export async function GET(request: NextRequest) {
  await requireRole("admin");
  // Only a click inside the app (or a typed URL) may start a flow; a cross-site request would overwrite the state cookie.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return NextResponse.redirect(new URL("/settings", request.url));
  }
  const result = startGoogleConnection();
  if (!result.ok) return NextResponse.redirect(new URL(`/settings?google=${result.error}`, request.url));

  const response = NextResponse.redirect(result.value.url);
  response.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, result.value.state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax, not strict: the callback is a top-level navigation from accounts.google.com and must carry it.
    sameSite: "lax",
    path: GOOGLE_CALLBACK_PATH,
    maxAge: GOOGLE_OAUTH_STATE_MAX_AGE_SECONDS,
  });
  return response;
}
