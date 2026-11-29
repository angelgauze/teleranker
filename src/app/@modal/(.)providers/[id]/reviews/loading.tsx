import { ProviderReviewsDialog } from "@/app/_components/provider-reviews-dialog";

export default function ProviderReviewsModalLoading() {
  return (
    <ProviderReviewsDialog title="Loading reviews">
      <div aria-busy="true" aria-live="polite" className="animate-pulse space-y-4 p-4 sm:p-7 motion-reduce:animate-none">
        <p role="status" className="text-sm text-fg-4">Loading reviews…</p>
        <div className="h-11 rounded-lg border border-line bg-surface" />
        <div className="h-32 rounded-xl border border-line bg-surface" />
        <div className="h-32 rounded-xl border border-line bg-surface" />
      </div>
    </ProviderReviewsDialog>
  );
}
