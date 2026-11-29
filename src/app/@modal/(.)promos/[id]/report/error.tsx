"use client";

import { ReportDialog } from "@/app/_components/report-dialog";
import { RetryButton } from "@/app/_components/retry-button";

export default function ReportModalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <ReportDialog title="Report unavailable">
      <div className="p-5 sm:p-7">
        <p role="alert" className="text-sm leading-relaxed text-fg-3">
          We couldn&rsquo;t open the report form. Please try again.
        </p>
        <div className="mt-5"><RetryButton onRetry={reset} /></div>
      </div>
    </ReportDialog>
  );
}
