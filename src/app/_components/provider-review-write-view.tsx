import type { ProviderOverview } from "@/lib/db/promos";
import { reviewTopicHref } from "@/lib/reviews/query";
import { ProviderReviewForm } from "./provider-review-form";
import { ProviderReviewsDialog } from "./provider-reviews-dialog";

const TITLE = "text-[28px] leading-[1.02] font-[560] tracking-[-0.035em] text-fg md:text-[56px] short:text-[28px]";

export function ProviderReviewWriteView({
  provider,
  inDialog,
}: {
  provider: ProviderOverview;
  inDialog: boolean;
}) {
  const backHref = reviewTopicHref(provider.id);
  const backLabel = `Back to ${provider.name} reviews`;

  if (inDialog) {
    return (
      <ProviderReviewsDialog
        title={`Review ${provider.name}`}
        backHref={backHref}
        backLabel={backLabel}
        replaceBack
      >
        <ProviderReviewForm
          providerId={provider.id}
          providerName={provider.name}
          inDialog
          backHref={backHref}
        />
      </ProviderReviewsDialog>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 pt-7 pb-16 sm:px-6 md:pt-12 short:pt-7">
      <header>
        {/* Full navigation avoids turning this direct page into the intercepted modal route. */}
        <a
          href={backHref}
          aria-label={backLabel}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-fg-3 underline underline-offset-4 hover:text-fg"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5m7 7-7-7 7-7" />
          </svg>
          {backLabel}
        </a>
        <h1 className={`mt-3 ${TITLE}`}>Review {provider.name}</h1>
      </header>
      <ProviderReviewForm
        providerId={provider.id}
        providerName={provider.name}
        inDialog={false}
        backHref={backHref}
      />
    </main>
  );
}
