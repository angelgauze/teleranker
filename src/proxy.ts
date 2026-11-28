import { NextResponse, type NextRequest } from "next/server";
import { readAdminConfig, readSessionToken, SESSION_COOKIE } from "./lib/admin/session";

/**
 * Sends visitors without a valid admin session to the sign-in page before an
 * admin page renders. This is only an early redirect: every admin page and
 * server action still calls requireAdmin() (docs/adr/0003-admin-sign-in.md).
 */
export function proxy(request: NextRequest) {
  const config = readAdminConfig();
  const session = config ? readSessionToken(request.cookies.get(SESSION_COOKIE)?.value, config) : null;
  if (session) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/sign-in", request.url));
}

export const config = {
  // Every admin page except the sign-in page itself.
  matcher: ["/admin", "/admin/((?!sign-in).*)"],
};
