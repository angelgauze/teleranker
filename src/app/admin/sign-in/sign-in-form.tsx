"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "../actions";

// Matches ADMIN_NAME_MAX_LENGTH in src/lib/admin/session.ts (not imported: it uses Node crypto).
const NAME_MAX_LENGTH = 40;

const FIELD =
  "mt-1.5 h-11 w-full rounded-lg border border-line bg-surface px-3 text-[15px] text-fg placeholder:text-fg-4 hover:border-line-strong focus-visible:border-fg-4 focus-visible:outline-none";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="admin-name" className="text-sm text-fg-2">
          Your name
        </label>
        <input id="admin-name" name="name" defaultValue={state.name} required maxLength={NAME_MAX_LENGTH} autoComplete="name" className={FIELD} />
      </div>
      <div>
        <label htmlFor="admin-passcode" className="text-sm text-fg-2">
          Team passcode
        </label>
        <input id="admin-passcode" name="passcode" type="password" required autoComplete="current-password" className={FIELD} />
      </div>
      <p role="alert" aria-live="assertive" className="min-h-5 text-sm text-fg-2">
        {state.error}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="h-11 w-full rounded-lg bg-fg text-sm font-[590] text-canvas hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
