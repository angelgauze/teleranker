import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { loadAdminCounts } from "@/lib/db/admin";
import { describeError } from "@/lib/db/errors";
import { loadReviewQueue, REVIEW_TABS, type AdminReviewRow, type ReviewQueue, type ReviewTab } from "@/lib/db/reviews";
import { findArea } from "@/lib/reviews/areas";
import { REVIEW_FLAG_LABELS } from "@/lib/reviews/flags";
import { REVIEW_TOPIC_LABELS } from "@/lib/reviews/topics";
import { formatDate } from "@/lib/ui/format";
import { decideReviewsAction, undoReviewsAction } from "../actions";
import { AdminHeader } from "../_components/admin-header";
import { DecisionQueue, type QueueItem, type QueueOption } from "../_components/decision-queue";
import { PageTitle, QueueNotice, QueueTabs, readShow, readTab, ShowingLine, ShowMore, PAGE_SIZE, type StatusTone } from "../_components/queue-parts";

// Admin data is per request and behind sign-in, so the page is never prerendered.
export const instant = false;

export const metadata: Metadata = { title: "Reviews · Admin", robots: { index: false, follow: false } };

const TAB_LABELS: Record<ReviewTab, string> = { PENDING: "Pending", FLAGGED: "Flagged", ACCEPTED: "Accepted", REJECTED: "Rejected" };
const STATUS: Record<AdminReviewRow["status"], { label: string; tone: StatusTone }> = {
  PENDING: { label: "Pending", tone: "waiting" },
  ACCEPTED: { label: "Accepted", tone: "done" },
  REJECTED: { label: "Rejected", tone: "declined" },
};
const EMPTY: Record<ReviewTab, string> = {
  PENDING: "No reviews waiting.",
  FLAGGED: "No flagged reviews waiting.",
  ACCEPTED: "No accepted reviews yet.",
  REJECTED: "No rejected reviews.",
};

const OPTIONS: [QueueOption<"ACCEPTED" | "REJECTED">, QueueOption<"ACCEPTED" | "REJECTED">] = [
  {
    status: "ACCEPTED",
    label: "Accept",
    outlined: true,
    doneOne: "Review accepted. It now shows in {subject}'s reviews.",
    doneMany: "{count} reviews accepted. They now show on the providers' pages.",
  },
  {
    status: "REJECTED",
    label: "Reject",
    outlined: false,
    doneOne: "Review rejected. It's kept here under Rejected.",
    doneMany: "{count} reviews rejected. They're kept here under Rejected.",
  },
];

function FlagTag({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-line-strong px-1.5 py-0.5 text-xs text-fg-2">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
      </svg>
      {label}
    </span>
  );
}

function toItem(row: AdminReviewRow): QueueItem {
  const topic = REVIEW_TOPIC_LABELS[row.topic];
  const area = findArea(row.areaCode)?.name;
  const decided = row.decidedAt && row.decidedBy ? `${formatDate(row.decidedAt)} by ${row.decidedBy}` : null;
  return {
    id: row.id,
    label: `${row.providerName} · ${topic}`,
    subject: row.providerName,
    status: row.status,
    statusLabel: STATUS[row.status].label,
    tone: STATUS[row.status].tone,
    sent: formatDate(row.createdAt),
    lead: (
      <>
        <p className="text-sm font-[590] text-fg">{row.providerName}</p>
        <p className="mt-0.5 text-sm text-fg-3">
          {topic}
          {area ? ` · ${area}` : ""}
        </p>
      </>
    ),
    body: (
      <>
        <p className="text-sm text-fg-4">{row.displayName ?? "Anonymous"}</p>
        <p className="mt-1 text-[15px] leading-relaxed break-words whitespace-pre-line text-fg">{row.body}</p>
        {row.flags.length > 0 ? (
          <p className="mt-2 flex flex-wrap gap-1.5">
            {row.flags.map((flag) => (
              <FlagTag key={flag} label={REVIEW_FLAG_LABELS[flag]} />
            ))}
          </p>
        ) : null}
        {decided ? <p className="mt-2 text-xs text-fg-4">Decided {decided}</p> : null}
      </>
    ),
  };
}

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const admin = await requireAdmin();
  const params = await searchParams;
  const tab = readTab(params.tab, REVIEW_TABS);
  const show = readShow(params.show);

  let queue: ReviewQueue | null = null;
  let counts: { reviews: number; reports: number } | null = null;
  try {
    [queue, counts] = await Promise.all([loadReviewQueue(tab, { take: show }), loadAdminCounts()]);
  } catch (error) {
    console.error("Failed to load the review queue:", describeError(error).message);
  }

  return (
    <>
      <AdminHeader current="reviews" counts={counts} name={admin.name} />
      <main data-bare className="mx-auto w-full max-w-[1200px] px-4 pt-7 pb-16 sm:px-6 md:pt-10">
        <PageTitle>Reviews</PageTitle>
        {queue ? (
          <>
            <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <QueueTabs
                basePath="/admin/reviews"
                current={tab}
                tabs={REVIEW_TABS.map((key) => ({ key, label: TAB_LABELS[key], count: queue.counts[key] }))}
              />
              <ShowingLine
                shown={queue.rows.length}
                total={queue.total}
                order={tab === "PENDING" || tab === "FLAGGED" ? "oldest first" : "newest first"}
              />
            </div>
            <div className="mt-2">
              <DecisionQueue
                items={queue.rows.map(toItem)}
                options={OPTIONS}
                decide={decideReviewsAction}
                undo={undoReviewsAction}
                emptyText={EMPTY[tab]}
                columns={{ lead: "Provider", body: "Review" }}
              />
            </div>
            <ShowMore href={`/admin/reviews?tab=${tab.toLowerCase()}&show=${show + PAGE_SIZE}`} remaining={queue.total - queue.rows.length} />
          </>
        ) : (
          <QueueNotice />
        )}
      </main>
    </>
  );
}
