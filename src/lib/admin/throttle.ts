/**
 * Wrong-passcode limit: after MAX_FAILURES wrong attempts from one address,
 * sign-in waits until WINDOW_MS has passed since the first of them.
 *
 * Kept in this server's memory (docs/adr/0003-admin-sign-in.md): it resets on
 * a restart and is per instance. Move it to the database or the host's rate
 * limiting if the site runs on many short-lived instances.
 */

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60_000;

interface Entry {
  failures: number;
  firstAt: number;
}

export class SignInThrottle {
  private readonly entries = new Map<string, Entry>();

  /** Milliseconds to wait before trying again, or 0 when an attempt is allowed. */
  waitMs(key: string, now = Date.now()): number {
    const entry = this.entries.get(key);
    if (!entry) return 0;
    if (now - entry.firstAt >= WINDOW_MS) {
      this.entries.delete(key);
      return 0;
    }
    return entry.failures >= MAX_FAILURES ? WINDOW_MS - (now - entry.firstAt) : 0;
  }

  fail(key: string, now = Date.now()): void {
    const entry = this.entries.get(key);
    if (!entry || now - entry.firstAt >= WINDOW_MS) this.entries.set(key, { failures: 1, firstAt: now });
    else entry.failures += 1;
  }

  succeed(key: string): void {
    this.entries.delete(key);
  }
}
