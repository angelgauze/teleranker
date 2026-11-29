"use client";

import { ProviderReviewsDialog } from "@/app/_components/provider-reviews-dialog";
import { RetryButton } from "@/app/_components/retry-button";

export default function ProviderReviewsModalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <ProviderReviewsDialog title="Reviews unavailable">
      <div className="p-4 sm:p-7">
        <p role="alert" className="text-[15px] leading-relaxed text-fg-3">
          We couldn&rsquo;t open these reviews. Please try again.
        </p>
        <div className="mt-5"><RetryButton onRetry={reset} /></div>
      </div>
    </ProviderReviewsDialog>
  );
}
