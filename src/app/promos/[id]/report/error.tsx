"use client";

import { RetryButton } from "@/app/_components/retry-button";

export default function ReportError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main data-bare className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-[34rem]">
        <h1 className="text-xl font-[590] text-fg">Report unavailable</h1>
        <p role="alert" className="mt-2 text-[15px] leading-relaxed text-fg-3">
          We couldn&rsquo;t open the report form. Please try again.
        </p>
        <div className="mt-5"><RetryButton onRetry={reset} /></div>
      </div>
    </main>
  );
}
