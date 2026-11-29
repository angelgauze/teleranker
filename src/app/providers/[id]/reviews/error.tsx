"use client";

import { RetryButton } from "@/app/_components/retry-button";

export default function ProviderReviewsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main data-bare className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-[34rem]">
        <h1 className="text-xl font-[590] text-fg">Reviews unavailable</h1>
        <p role="alert" className="mt-2 text-[15px] leading-relaxed text-fg-3">
          We couldn&rsquo;t open these reviews. Please try again.
        </p>
        <div className="mt-5"><RetryButton onRetry={reset} /></div>
      </div>
    </main>
  );
}
