# ADR 0003 — Admin sign-in with a shared team passcode

- **Status:** Accepted, 2026-11-29

## Context

The admin panel (review queue, reports queue) changes what visitors see, so
AGENTS.md requires an authorization check on every admin page and action, and
asks for the approach to be documented before it is built (section 10). The
team is three developers. Visitors have no accounts and none are planned.

An unlisted address alone is not enough: addresses leak through history,
screenshots and logs, and Next.js server actions can be called directly by
anyone who finds them.

## Decision

One **shared team passcode**. Nothing about admins is stored in the database.

| Piece | Where it lives |
| --- | --- |
| `ADMIN_PASSCODE_HASH` | Environment variable (`.env` locally, the host's secret settings in production). An scrypt hash with its own random salt, never the passcode itself. |
| `ADMIN_SESSION_SECRET` | Environment variable. A random key (32+ bytes) that signs the session cookie. |
| The passcode | Each teammate's password manager. Never in git, chat logs or the database. |

How it works:

1. `pnpm admin:passcode` asks for a new passcode and prints the
   `ADMIN_PASSCODE_HASH` line to paste into `.env` (and the host's settings).
2. `/admin/sign-in` asks for **your name** and **the passcode**. The server
   hashes the passcode with the stored salt and compares the result in
   constant time.
3. On a match it sets a session cookie: `httpOnly`, `secure` in production,
   `sameSite=strict`, path `/admin`, for 12 hours. The cookie holds the name
   and an expiry, signed with HMAC-SHA256 using `ADMIN_SESSION_SECRET`. The
   signature also covers the current passcode hash, so **changing the
   passcode ends every session**.
4. `src/proxy.ts` sends anyone without a valid cookie to the sign-in page,
   and **every admin page and server action calls `requireAdmin()`**, which
   checks the cookie again on the server. The proxy alone is not the check.
5. After 5 wrong attempts from one address, sign-in waits 15 minutes.
6. Each decision (accept, reject, undo, mark fixed, dismiss) records the name
   given at sign-in and the time.

Everything uses Node's built-in `crypto` (`scrypt`, `createHmac`,
`timingSafeEqual`, `randomBytes`). **No new dependency.**

## Consequences

- Fast to build and nothing extra to host or pay for.
- The name recorded on a decision is **trusted, not verified**: anyone with the
  passcode can type any name. Good enough for a three-person team; not an
  audit trail.
- Removing one person means choosing a new passcode for everyone.
- The wrong-attempt limit is kept in the server's memory, so it resets on a
  restart and is per instance. If the site is hosted on many short-lived
  instances, move the counter to the database or the host's rate limiting.
- If the team grows or needs real per-person accountability, switch to
  accounts (alternative 1) without changing the admin pages: only the
  sign-in page and `requireAdmin()` change.

## Alternatives considered

1. **Accounts in Neon.** An `AdminUser` table with scrypt-hashed passwords,
   created by a CLI command. Per-person sign-in and removal, verified names on
   decisions; more code (account commands, a table, password resets).
2. **Neon Auth.** Managed sign-in with users kept by Neon. Adds a dependency
   and ties sign-in to the database provider.
3. **Auth.js with GitHub sign-in**, limited to the team's accounts. Adds
   `next-auth` and a GitHub OAuth app.
4. **Hosting-level protection** (for example Vercel Deployment Protection or
   Cloudflare Access). Depends on the hosting decision, which is still open.
5. **An unlisted address only.** Rejected: not an authorization check.
