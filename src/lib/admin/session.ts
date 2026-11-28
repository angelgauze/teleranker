import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Admin sign-in with one shared team passcode (docs/adr/0003-admin-sign-in.md).
 * Nothing about admins is stored in the database:
 *
 * - ADMIN_PASSCODE_HASH: an scrypt hash of the passcode with its own salt,
 *   made by `pnpm admin:passcode`.
 * - ADMIN_SESSION_SECRET: a random key that signs the session cookie.
 *
 * The cookie holds the name typed at sign-in and an expiry, signed with
 * HMAC-SHA256. The signature also covers the passcode hash, so choosing a new
 * passcode ends every session.
 */

export const SESSION_COOKIE = "tr_admin";
export const SESSION_HOURS = 12;
export const ADMIN_NAME_MAX_LENGTH = 40;
export const PASSCODE_MIN_LENGTH = 12;

const SCRYPT = { N: 16384, r: 8, p: 1, keyLength: 32 } as const;

/** "scrypt$N$r$p$salt$hash" (salt and hash in base64url). */
export function hashPasscode(passcode: string, salt: Buffer = randomBytes(16)): string {
  const hash = scryptSync(passcode, salt, SCRYPT.keyLength, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return ["scrypt", SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString("base64url"), hash.toString("base64url")].join("$");
}

/** True when the passcode matches the stored hash; compared in constant time. */
export function verifyPasscode(passcode: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltText, hashText] = parts;
  const expected = Buffer.from(hashText, "base64url");
  if (expected.length === 0) return false;
  let actual: Buffer;
  try {
    actual = scryptSync(passcode, Buffer.from(saltText, "base64url"), expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export interface AdminConfig {
  passcodeHash: string;
  sessionSecret: string;
}

/** The admin settings, or null when sign-in is not set up (the panel then stays closed). */
export function readAdminConfig(env: Record<string, string | undefined> = process.env): AdminConfig | null {
  const passcodeHash = env.ADMIN_PASSCODE_HASH?.trim();
  const sessionSecret = env.ADMIN_SESSION_SECRET?.trim();
  if (!passcodeHash?.startsWith("scrypt$") || !sessionSecret || sessionSecret.length < 32) return null;
  return { passcodeHash, sessionSecret };
}

export interface AdminSession {
  /** The name typed at sign-in, recorded on each decision (trusted, not verified). */
  name: string;
  expiresAt: number;
}

function sign(payload: string, config: AdminConfig): string {
  return createHmac("sha256", config.sessionSecret).update(`${payload}.${config.passcodeHash}`).digest("base64url");
}

export function createSessionToken(name: string, config: AdminConfig, now = Date.now()): string {
  const session: AdminSession = { name, expiresAt: now + SESSION_HOURS * 3_600_000 };
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload, config)}`;
}

/** The session in a cookie value, or null when it is missing, tampered with, expired or from an old passcode. */
export function readSessionToken(token: string | undefined, config: AdminConfig, now = Date.now()): AdminSession | null {
  if (!token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(payload, config));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<AdminSession>;
    if (typeof session.name !== "string" || typeof session.expiresAt !== "number") return null;
    if (session.expiresAt <= now) return null;
    return { name: session.name, expiresAt: session.expiresAt };
  } catch {
    return null;
  }
}

/** A trimmed name with single spaces, 1–40 characters, or null. */
export function normalizeAdminName(raw: string): string | null {
  const name = raw.replace(/\s+/g, " ").trim();
  return name.length > 0 && name.length <= ADMIN_NAME_MAX_LENGTH ? name : null;
}
