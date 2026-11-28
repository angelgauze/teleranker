import Link from "next/link";

/** Shared pieces of the two admin queues (server components). */

export type StatusTone = "waiting" | "done" | "declined";

/** Hollow dot = waiting, filled dot = accepted/fixed, ✕ = rejected/dismissed; always with a label. */
export function DecisionMark({ tone }: { tone: StatusTone }) {
  if (tone === "done") return <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-fg-2" />;
  if (tone === "declined") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    );
  }
  return <span aria-hidden="true" className="size-2 shrink-0 rounded-full border-[1.5px] border-fg-3" />;
}

export function PageTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="text-[28px] leading-[1.05] font-[560] tracking-[-0.03em] text-fg md:text-[40px]">{children}</h1>;
}

/** The segmented tab filter with counts ("Pending 12 | Flagged 2 | …"); links, so each tab has an address. */
export function QueueTabs<T extends string>({
  basePath,
  tabs,
  current,
}: {
  basePath: string;
  tabs: Array<{ key: T; label: string; count: number | null }>;
  current: T;
}) {
  return (
    <nav aria-label="Filter">
      {/* Equal columns on phones so every tab fits without side-scrolling. */}
      <ul className="grid auto-cols-fr grid-flow-col rounded-lg border border-line bg-surface p-0.5 sm:inline-flex">
        {tabs.map((tab) => {
          const active = tab.key === current;
          return (
            <li key={tab.key}>
              <Link
                href={`${basePath}?tab=${tab.key.toLowerCase()}`}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center justify-center gap-1 rounded-md px-1 text-[13px] whitespace-nowrap focus-visible:outline-2 sm:gap-1.5 sm:px-3 sm:text-sm ${
                  active ? "bg-selected text-fg" : "text-fg-3 hover:text-fg"
                }`}
              >
                {tab.label}
                {tab.count !== null ? <span className="tabular-nums text-fg-4">{tab.count}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** "Showing 5 of 12 · oldest first", then "Show more" when there is more. */
export function ShowingLine({ shown, total, order }: { shown: number; total: number; order: string }) {
  return (
    <p className="text-sm text-fg-4 tabular-nums">
      Showing {shown} of {total} · {order}
    </p>
  );
}

export function ShowMore({ href, remaining }: { href: string; remaining: number }) {
  if (remaining <= 0) return null;
  return (
    <div className="mt-6 flex justify-center">
      <Link
        href={href}
        scroll={false}
        className="flex h-11 items-center rounded-lg border border-line bg-surface px-4 text-sm text-fg-2 hover:border-line-strong hover:text-fg focus-visible:outline-2"
      >
        Show more <span className="ml-1.5 text-fg-4 tabular-nums">{remaining} left</span>
      </Link>
    </div>
  );
}

export function QueueNotice() {
  return (
    <section role="status" className="mt-8 rounded-xl border border-line-strong bg-surface p-5 text-sm leading-relaxed text-fg-2">
      <h2 className="font-[590] text-fg">The queue couldn&rsquo;t load</h2>
      <p className="mt-1">The database didn&rsquo;t answer. Reload the page to try again.</p>
    </section>
  );
}

/** How many rows a page shows: 25 at a time, up to 200. */
export const PAGE_SIZE = 25;
export function readShow(raw: string | string[] | undefined): number {
  const value = Number(Array.isArray(raw) ? raw[0] : raw);
  if (!Number.isFinite(value) || value < PAGE_SIZE) return PAGE_SIZE;
  return Math.min(200, Math.ceil(value / PAGE_SIZE) * PAGE_SIZE);
}

export function readTab<T extends string>(raw: string | string[] | undefined, tabs: readonly T[]): T {
  const value = String(Array.isArray(raw) ? raw[0] : (raw ?? "")).toUpperCase();
  return (tabs as readonly string[]).includes(value) ? (value as T) : tabs[0];
}

