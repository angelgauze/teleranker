import Link from "next/link";
import { signOut } from "../actions";
import { Logo } from "../../_components/logo";

/**
 * The admin panel's own header (docs/design.md, Admin): logo, an ADMIN badge,
 * the two queues with what is waiting, View site, and Sign out. Admin pages
 * are bare (`<main data-bare>`), so the site header stays hidden.
 */
export function AdminHeader({
  current,
  counts,
  name,
}: {
  current: "reviews" | "reports";
  counts: { reviews: number; reports: number } | null;
  name: string;
}) {
  const links = [
    { key: "reviews", href: "/admin/reviews", label: "Reviews", count: counts?.reviews },
    { key: "reports", href: "/admin/reports", label: "Reports", count: counts?.reports },
  ] as const;

  return (
    <header className="sticky top-0 z-30 border-b border-line-soft bg-canvas">
      <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center gap-3 px-4 sm:h-15 sm:gap-5 sm:px-6">
        <Link href="/admin/reviews" aria-label="Admin home" className="flex items-center gap-2.5 rounded focus-visible:outline-2 focus-visible:outline-offset-4">
          <span className="hidden sm:inline">
            <Logo size={20} />
          </span>
          <span className="rounded border border-line-strong px-1.5 py-0.5 text-[11px] font-[590] tracking-[0.06em] text-fg-2">ADMIN</span>
        </Link>

        <nav aria-label="Admin" className="flex items-center gap-0.5">
          {links.map((link) => {
            const active = link.key === current;
            return (
              <Link
                key={link.key}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm focus-visible:outline-2 sm:px-3 ${
                  active ? "bg-raised text-fg" : "text-fg-3 hover:bg-raised hover:text-fg"
                }`}
              >
                {link.label}
                {link.count !== undefined ? <span className="tabular-nums text-fg-4">{link.count}</span> : null}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <Link href="/" className="hidden h-11 items-center rounded-lg px-2 text-sm text-fg-3 hover:text-fg focus-visible:outline-2 sm:flex">
            View site <span aria-hidden="true">&nbsp;↗</span>
          </Link>
          <span aria-hidden="true" className="hidden h-5 w-px bg-line sm:block" />
          <span className="hidden max-w-[10rem] truncate text-sm text-fg-4 md:block" title={`Signed in as ${name}`}>
            {name}
          </span>
          <form action={signOut}>
            <button type="submit" className="h-11 rounded-lg px-2.5 text-sm text-fg-3 hover:bg-raised hover:text-fg focus-visible:outline-2">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
