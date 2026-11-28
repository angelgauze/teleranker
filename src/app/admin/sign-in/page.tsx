import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin/auth";
import { readAdminConfig } from "@/lib/admin/session";
import { Logo } from "../../_components/logo";
import { SignInForm } from "./sign-in-form";

// Reads the session cookie, so it is per request.
export const instant = false;

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

/** A bare page: name and the team's passcode (docs/adr/0003-admin-sign-in.md). */
export default async function SignInPage() {
  await connection();
  if (await getAdminSession()) redirect("/admin/reviews");
  const configured = readAdminConfig() !== null;

  return (
    <main data-bare className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-[21rem]">
        <div className="flex items-center gap-2.5">
          <Logo size={20} />
          <span className="rounded border border-line-strong px-1.5 py-0.5 text-[11px] font-[590] tracking-[0.06em] text-fg-2">ADMIN</span>
        </div>
        <h1 className="mt-8 text-xl leading-tight font-[590] tracking-[-0.02em] text-fg">Sign in</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-fg-3">
          For the TeleRanker team. Your name is saved with each decision you make.
        </p>
        {configured ? (
          <SignInForm />
        ) : (
          <p role="status" className="mt-6 rounded-xl border border-line-strong bg-surface p-4 text-sm leading-relaxed text-fg-2">
            Sign-in isn&rsquo;t set up on this server yet. Set <code>ADMIN_PASSCODE_HASH</code> and <code>ADMIN_SESSION_SECRET</code> (run{" "}
            <code>pnpm admin:passcode</code>).
          </p>
        )}
        <Link href="/" className="mt-8 inline-flex h-11 items-center text-sm text-fg-3 hover:text-fg">
          <span aria-hidden="true">←&nbsp;</span>Back to promos
        </Link>
      </div>
    </main>
  );
}
