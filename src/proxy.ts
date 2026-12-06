import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate: visitors without a session cookie are sent to sign in
 * before protected pages render. This is a convenience only — the real
 * checks (valid session, role, permission) run on the server in every admin
 * layout, page, server action and route handler.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/account/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/account", "/account/orders/:path*", "/account/profile", "/account/addresses"],
};
