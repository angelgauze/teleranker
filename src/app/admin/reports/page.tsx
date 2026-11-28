import type { Metadata } from "next";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { reportSummary } from "@/lib/admin/report-text";
import { loadAdminCounts } from "@/lib/db/admin";
import { describeError } from "@/lib/db/errors";
import { loadReportQueue, REPORT_TABS, type AdminReportRow, type ReportQueue, type ReportTab } from "@/lib/db/reports";
import { REPORT_REASON_LABELS } from "@/lib/schema/report";
import { COMPATIBILITY_LABELS, formatDate, formatGb, formatPeso } from "@/lib/ui/format";
import { decideReportsAction, undoReportsAction } from "../actions";
import { AdminHeader } from "../_components/admin-header";
import { DecisionQueue, type QueueItem, type QueueOption } from "../_components/decision-queue";
import { PageTitle, QueueNotice, QueueTabs, readShow, readTab, ShowingLine, ShowMore, PAGE_SIZE, type StatusTone } from "../_components/queue-parts";

// Admin data is per request and behind sign-in, so the page is never prerendered.
export const instant = false;

export const metadata: Metadata = { title: "Reports · Admin", robots: { index: false, follow: false } };

const TAB_LABELS: Record<ReportTab, string> = { OPEN: "Open", FIXED: "Fixed", DISMISSED: "Dismissed" };
const STATUS: Record<AdminReportRow["status"], { label: string; tone: StatusTone }> = {
  OPEN: { label: "Open", tone: "waiting" },
  FIXED: { label: "Fixed", tone: "done" },
  DISMISSED: { label: "Dismissed", tone: "declined" },
};
const EMPTY: Record<ReportTab, string> = {
  OPEN: "No reports waiting.",
  FIXED: "No reports marked fixed yet.",
  DISMISSED: "No dismissed reports.",
};

const OPTIONS: [QueueOption<"FIXED" | "DISMISSED">, QueueOption<"FIXED" | "DISMISSED">] = [
  {
    status: "FIXED",
    label: "Mark fixed",
    bulkLabel: "Mark {count} fixed",
    outlined: true,
    doneOne: "Report marked fixed for {subject}.",
    doneMany: "{count} reports marked fixed.",
  },
  {
    status: "DISMISSED",
    label: "Dismiss",
    outlined: false,
    doneOne: "Report dismissed. It's kept here under Dismissed.",
    doneMany: "{count} reports dismissed. They're kept here under Dismissed.",
  },
];

/** "₱70 · 10 GB · 7 days · 4G and 5G": what we list now. */
function listedLine(row: AdminReportRow): string {
  const { listed } = row;
  return [
    formatPeso(listed.priceCentavos),
    listed.dataGb === null ? "data not listed" : formatGb(listed.dataGb),
    listed.validityDays === null ? "days not listed" : `${listed.validityDays} day${listed.validityDays === 1 ? "" : "s"}`,
    COMPATIBILITY_LABELS[listed.compatibility],
  ].join(" · ");
}

function toItem(row: AdminReportRow): QueueItem {
  const decided = row.decidedAt && row.decidedBy ? `${formatDate(row.decidedAt)} by ${row.decidedBy}` : null;
  return {
    id: row.id,
    label: `${row.promoName} · ${REPORT_REASON_LABELS[row.reason]}`,
    subject: row.promoName,
    status: row.status,
    statusLabel: STATUS[row.status].label,
    tone: STATUS[row.status].tone,
    sent: formatDate(row.createdAt),
    lead: (
      <>
        <p className="text-sm font-[590] break-words text-fg">{row.promoName}</p>
        <p className="mt-0.5 text-sm text-fg-3">{row.providerName}</p>
        <p className="mt-1 text-xs text-fg-4 tabular-nums">Listed {listedLine(row)}</p>
      </>
    ),
    body: (
      <>
        <p className="text-sm text-fg-4">{REPORT_REASON_LABELS[row.reason]}</p>
        <p className="mt-1 text-[15px] text-fg tabular-nums">{reportSummary(row.reason, row.seenWhere, row.listed, row.seen)}</p>
        {row.checkUrl ? (
          <p className="mt-2 text-sm">
            <a
              href={row.checkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg-2 underline decoration-line-strong underline-offset-4 hover:text-fg hover:decoration-fg"
            >
              Check against {row.checkIsProviderPage ? "the provider's promo page" : "the official source"}
              <span aria-hidden="true"> ↗</span>
            </a>
          </p>
        ) : (
          <p className="mt-2 text-sm text-fg-4">No official source to check against.</p>
        )}
        {decided ? <p className="mt-2 text-xs text-fg-4">Decided {decided}</p> : null}
      </>
    ),
  };
}

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const admin = await requireAdmin();
  const params = await searchParams;
  const tab = readTab(params.tab, REPORT_TABS);
  const show = readShow(params.show);

  let queue: ReportQueue | null = null;
  let counts: { reviews: number; reports: number } | null = null;
  try {
    [queue, counts] = await Promise.all([loadReportQueue(tab, { take: show }), loadAdminCounts()]);
  } catch (error) {
    console.error("Failed to load the report queue:", describeError(error).message);
  }

  return (
    <>
      <AdminHeader current="reports" counts={counts} name={admin.name} />
      <main data-bare className="mx-auto w-full max-w-[1200px] px-4 pt-7 pb-16 sm:px-6 md:pt-10">
        <PageTitle>Reports</PageTitle>
        {queue ? (
          <>
            <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <QueueTabs
                basePath="/admin/reports"
                current={tab}
                tabs={REPORT_TABS.map((key) => ({ key, label: TAB_LABELS[key], count: queue.counts[key] }))}
              />
              <ShowingLine shown={queue.rows.length} total={queue.total} order={tab === "OPEN" ? "oldest first" : "newest first"} />
            </div>
            <div className="mt-2">
              <DecisionQueue
                items={queue.rows.map(toItem)}
                options={OPTIONS}
                decide={decideReportsAction}
                undo={undoReportsAction}
                emptyText={EMPTY[tab]}
                columns={{ lead: "Promo", body: "Report" }}
              />
            </div>
            <ShowMore href={`/admin/reports?tab=${tab.toLowerCase()}&show=${show + PAGE_SIZE}`} remaining={queue.total - queue.rows.length} />
          </>
        ) : (
          <QueueNotice />
        )}
      </main>
    </>
  );
}
