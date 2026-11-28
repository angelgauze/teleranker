import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  createSessionToken,
  readAdminConfig,
  readSessionToken,
  SESSION_COOKIE,
  SESSION_HOURS,
  type AdminConfig,
  type AdminSession,
} from "./session";
import { SignInThrottle } from "./throttle";

/**
 * Server-side admin checks (docs/adr/0003-admin-sign-in.md). Every admin page
 * and every admin server action calls requireAdmin(); the proxy in
 * src/proxy.ts only redirects early and is never the check on its own.
 * Imports next/headers, so it can only run on the server.
 */

export const SIGN_IN_PATH = "/admin/sign-in";

/** The signed-in admin, or null. Never throws. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const config = readAdminConfig();
  if (!config) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return readSessionToken(token, config);
}

/** The signed-in admin; sends anyone else to the sign-in page. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect(SIGN_IN_PATH);
  return session;
}

export async function startSession(name: string, config: AdminConfig): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(name, config), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
}

/** One throttle per server process (see throttle.ts for its limits). */
const globalForThrottle = globalThis as unknown as { adminSignInThrottle?: SignInThrottle };
export const signInThrottle = (globalForThrottle.adminSignInThrottle ??= new SignInThrottle());

/** The caller's address for the wrong-passcode limit; "unknown" when the host gives none. */
export async function clientKey(): Promise<string> {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown";
}
