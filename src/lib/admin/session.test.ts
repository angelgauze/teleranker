import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  hashPasscode,
  normalizeAdminName,
  readAdminConfig,
  readSessionToken,
  SESSION_HOURS,
  verifyPasscode,
} from "./session";
import { MAX_FAILURES, SignInThrottle, WINDOW_MS } from "./throttle";

const SECRET = "x".repeat(48);
const passcodeHash = hashPasscode("correct horse battery staple");
const config = { passcodeHash, sessionSecret: SECRET };

describe("passcode hashing", () => {
  it("accepts the right passcode and rejects others", () => {
    expect(verifyPasscode("correct horse battery staple", passcodeHash)).toBe(true);
    expect(verifyPasscode("correct horse battery stapl", passcodeHash)).toBe(false);
    expect(verifyPasscode("", passcodeHash)).toBe(false);
  });

  it("salts every hash, so the same passcode never hashes the same way twice", () => {
    expect(hashPasscode("same passcode here")).not.toBe(hashPasscode("same passcode here"));
  });

  it("rejects malformed stored hashes instead of throwing", () => {
    expect(verifyPasscode("anything", "plain-text")).toBe(false);
    expect(verifyPasscode("anything", "scrypt$16384$8$1$$")).toBe(false);
  });
});

describe("readAdminConfig", () => {
  it("is null until both settings are present and the secret is long enough", () => {
    expect(readAdminConfig({})).toBeNull();
    expect(readAdminConfig({ ADMIN_PASSCODE_HASH: passcodeHash, ADMIN_SESSION_SECRET: "short" })).toBeNull();
    expect(readAdminConfig({ ADMIN_PASSCODE_HASH: "plain", ADMIN_SESSION_SECRET: SECRET })).toBeNull();
    expect(readAdminConfig({ ADMIN_PASSCODE_HASH: passcodeHash, ADMIN_SESSION_SECRET: SECRET })).toEqual(config);
  });
});

describe("session tokens", () => {
  const now = Date.UTC(2026, 10, 29, 8);

  it("round-trips the name until it expires", () => {
    const token = createSessionToken("Aeron", config, now);
    expect(readSessionToken(token, config, now + 1000)?.name).toBe("Aeron");
    expect(readSessionToken(token, config, now + SESSION_HOURS * 3_600_000)).toBeNull();
  });

  it("rejects a tampered token", () => {
    const token = createSessionToken("Aeron", config, now);
    const [payload, signature] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ name: "Someone", expiresAt: now + 1e9 })).toString("base64url");
    expect(readSessionToken(`${forged}.${signature}`, config, now)).toBeNull();
    expect(readSessionToken(`${payload}.${signature}x`, config, now)).toBeNull();
    expect(readSessionToken(`${payload}.${signature}.extra`, config, now)).toBeNull();
    expect(readSessionToken(undefined, config, now)).toBeNull();
  });

  it("ends every session when the passcode or the secret changes", () => {
    const token = createSessionToken("Aeron", config, now);
    expect(readSessionToken(token, { ...config, passcodeHash: hashPasscode("a brand new passcode") }, now)).toBeNull();
    expect(readSessionToken(token, { ...config, sessionSecret: "y".repeat(48) }, now)).toBeNull();
  });
});

describe("normalizeAdminName", () => {
  it("trims and collapses spaces, and rejects blank or over-long names", () => {
    expect(normalizeAdminName("  Aeron   B ")).toBe("Aeron B");
    expect(normalizeAdminName("   ")).toBeNull();
    expect(normalizeAdminName("a".repeat(41))).toBeNull();
  });
});

describe("SignInThrottle", () => {
  it("waits after too many wrong attempts and lifts after the window", () => {
    const throttle = new SignInThrottle();
    const t0 = 1_000_000;
    for (let i = 0; i < MAX_FAILURES - 1; i += 1) throttle.fail("ip", t0);
    expect(throttle.waitMs("ip", t0)).toBe(0);
    throttle.fail("ip", t0);
    expect(throttle.waitMs("ip", t0 + 60_000)).toBe(WINDOW_MS - 60_000);
    expect(throttle.waitMs("ip", t0 + WINDOW_MS)).toBe(0);
  });

  it("clears on success and keeps addresses apart", () => {
    const throttle = new SignInThrottle();
    for (let i = 0; i < MAX_FAILURES; i += 1) throttle.fail("a", 0);
    expect(throttle.waitMs("b", 0)).toBe(0);
    throttle.succeed("a");
    expect(throttle.waitMs("a", 0)).toBe(0);
  });
});
