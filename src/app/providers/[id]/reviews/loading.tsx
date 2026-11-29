export default function ProviderReviewsLoading() {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 pt-7 pb-16 sm:px-6 md:pt-16" aria-busy="true" aria-live="polite">
      <p role="status" className="text-sm text-fg-4">Loading reviews…</p>
      <div className="mt-6 animate-pulse space-y-3 motion-reduce:animate-none" aria-hidden="true">
        <div className="h-12 w-1/2 rounded-lg bg-raised" />
        <div className="h-11 rounded-lg border border-line bg-surface" />
        <div className="h-32 rounded-xl border border-line bg-surface" />
        <div className="h-32 rounded-xl border border-line bg-surface" />
      </div>
    </main>
  );
}
