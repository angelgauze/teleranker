import { ReportDialog } from "@/app/_components/report-dialog";

export default function ReportModalLoading() {
  return (
    <ReportDialog title="Loading report">
      <div aria-busy="true" aria-live="polite" className="animate-pulse space-y-4 p-5 sm:p-7 motion-reduce:animate-none">
        <p role="status" className="text-sm text-fg-4">Loading report…</p>
        <div className="h-20 rounded-lg bg-surface" />
        <div className="h-64 rounded-lg bg-surface" />
      </div>
    </ReportDialog>
  );
}
