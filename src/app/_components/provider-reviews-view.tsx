import { notFound } from "next/navigation";
import Link from "next/link";
import { describeError } from "@/lib/db/errors";
import { loadProviderOverview, type ProviderOverview } from "@/lib/db/promos";
import { loadProviderReviews, type ProviderReviewPage, type PublicReview } from "@/lib/db/reviews";
import { findArea } from "@/lib/reviews/areas";
import { parseReviewShowCount, parseReviewTopic, reviewShowMoreHref, reviewTopicHref, reviewWriteHref } from "@/lib/reviews/query";
import { REVIEW_TOPICS, REVIEW_TOPIC_LABELS, type ReviewTopic } from "@/lib/reviews/topics";
import { formatDate } from "@/lib/ui/format";
import { PAGE_SIZE } from "@/lib/ui/paging";
import { ProviderReviewsDialog } from "./provider-reviews-dialog";
import { ProviderReviewWriteView } from "./provider-review-write-view";
import { RetryButton } from "./retry-button";

type SearchParams = Record<string, string | string[] | undefined>;

const TITLE = "text-[28px] leading-[1.02] font-[560] tracking-[-0.035em] text-fg md:text-[56px] short:text-[28px]";

function ReviewCard({ review }: { review: PublicReview }) {
  const area = review.areaCode ? (findArea(review.areaCode)?.name ?? "Area unavailable") : undefined;
  const details = [area, formatDate(review.createdAt)].join(" · ");

  return (
    <article className="rounded-xl border border-line-soft bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="inline-flex min-h-7 items-center rounded-md border border-line-strong px-2 text-xs font-medium text-fg">
          {REVIEW_TOPIC_LABELS[review.topic]}
        </span>
        <span className="text-[13px] text-fg-3">{review.displayName ?? "Anonymous"}</span>
      </div>
      <p className="mt-2 text-xs text-fg-4">{details}</p>
      <p className="mt-2 break-words whitespace-pre-line text-[15px] leading-relaxed text-fg-2">{review.body}</p>
    </article>
  );
}

function TopicFilters({
  providerId,
  selected,
  counts,
  inDialog,
}: {
  providerId: string;
  selected: ReviewTopic | undefined;
  counts: ProviderReviewPage["topicCounts"];
  inDialog: boolean;
}) {
  const allCount = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const options: Array<{ topic?: ReviewTopic; label: string; count: number }> = [
    { label: "All", count: allCount },
    ...REVIEW_TOPICS.map((topic) => ({
      topic,
      label: REVIEW_TOPIC_LABELS[topic],
      count: counts[topic],
    })),
  ];

  return (
    <nav aria-label="Filter reviews by topic" className="mt-4">
      <div className="flex flex-wrap gap-1 rounded-xl border border-line-soft bg-surface p-1">
        {options.map(({ topic, label, count }) => {
          const current = topic === selected;
          return (
            <Link
              key={topic ?? "all"}
              href={reviewTopicHref(providerId, topic)}
              replace={inDialog}
              aria-current={current ? "page" : undefined}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] focus-visible:outline-2 ${
                current ? "bg-selected font-medium text-fg" : "text-fg-3 hover:bg-selected hover:text-fg"
              }`}
            >
              <span>{label}</span>
              <span className="tabular-nums text-fg-4">{count}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function ReviewsList({
  provider,
  topic,
  showCount,
  result,
  inDialog,
}: {
  provider: ProviderOverview;
  topic: ReviewTopic | undefined;
  showCount: number;
  result: ProviderReviewPage;
  inDialog: boolean;
}) {
  const allCount = Object.values(result.topicCounts).reduce((sum, count) => sum + count, 0);
  const moreHref = reviewShowMoreHref(provider.id, topic, showCount);
  const hasMore = result.reviews.length < result.total && moreHref !== undefined;
  const moreCount = Math.min(PAGE_SIZE, result.total - result.reviews.length);

  return (
    <>
      <TopicFilters providerId={provider.id} selected={topic} counts={result.topicCounts} inDialog={inDialog} />
      <p className="mt-4 text-xs text-fg-4">
        Newest first
        {result.total > 0 ? ` · Showing ${result.reviews.length} of ${result.total}` : ""}
        {topic && allCount > 0 ? ` · ${allCount} reviews total` : ""}
      </p>

      {result.reviews.length > 0 ? (
        <ol className="mt-3 grid gap-3">
          {result.reviews.map((review) => (
            <li key={review.id}>
              <ReviewCard review={review} />
            </li>
          ))}
        </ol>
      ) : (
        <p role="status" className="mt-5 rounded-xl border border-line-soft bg-surface p-5 text-sm text-fg-3">
          {topic ? `No ${REVIEW_TOPIC_LABELS[topic].toLowerCase()} reviews yet.` : "No reviews yet."}
        </p>
      )}

      {hasMore ? (
        <div className="mt-4">
          <Link
            href={moreHref}
            replace={inDialog}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-line-strong px-4 text-[13px] font-medium text-fg hover:border-fg-4 focus-visible:outline-2 sm:w-auto"
          >
            Show {moreCount} more
          </Link>
        </div>
      ) : null}

      <section aria-labelledby="write-review-heading" className="mt-8 border-t border-line-soft pt-6 sm:mt-10 sm:pt-8">
        <h2 id="write-review-heading" className="text-lg font-[590] tracking-[-0.02em] text-fg">
          Used {provider.name}?
        </h2>
        <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-fg-3">
          Tell others how its signal, speed or service has been where you are.
        </p>
        <Link
          href={reviewWriteHref(provider.id)}
          replace={inDialog}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-line-strong px-4 text-[13px] font-medium text-fg hover:border-fg-4 focus-visible:outline-2 sm:w-auto"
        >
          Write a review
          <span aria-hidden="true" className="ml-1.5">→</span>
        </Link>
      </section>
    </>
  );
}

function ReviewsUnavailable({
  inDialog,
  providerName,
}: {
  inDialog: boolean;
  providerName?: string;
}) {
  const body = (
    <div role="alert" className="rounded-xl border border-line bg-surface p-5 sm:p-7">
      <h2 className="font-[590] text-fg">Reviews unavailable</h2>
      <p className="mt-2 text-sm leading-relaxed text-fg-3">
        We couldn&rsquo;t load these reviews right now. Try again in a moment.
      </p>
      <div className="mt-4">
        <RetryButton />
      </div>
    </div>
  );

  return inDialog ? (
    <ProviderReviewsDialog title={providerName ? `${providerName} reviews` : "Reviews unavailable"}>
      <div className="p-4 sm:p-7">{body}</div>
    </ProviderReviewsDialog>
  ) : (
    <main data-bare className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-[34rem]">{body}</div>
    </main>
  );
}

function ProviderNotFound() {
  return (
    <ProviderReviewsDialog title="Provider not found">
      <div role="status" className="p-5 sm:p-7">
        <p className="text-sm leading-relaxed text-fg-3">This provider isn&rsquo;t listed.</p>
        {/* A full navigation closes the reviews pop-up. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/providers" className="mt-4 inline-flex min-h-11 items-center text-sm text-fg underline underline-offset-4">
          Back to providers
        </a>
      </div>
    </ProviderReviewsDialog>
  );
}

function ReviewsContent({
  provider,
  result,
  topic,
  showCount,
  inDialog,
}: {
  provider: ProviderOverview;
  result: ProviderReviewPage;
  topic: ReviewTopic | undefined;
  showCount: number;
  inDialog: boolean;
}) {
  const reviewCount = Object.values(result.topicCounts).reduce((sum, count) => sum + count, 0);
  const title = `${provider.name} reviews · ${reviewCount}`;
  const body = (
    <div className={inDialog ? "px-4 pb-7 sm:px-7" : "mt-7 max-w-[760px] md:mt-10"}>
      <ReviewsList provider={provider} topic={topic} showCount={showCount} result={result} inDialog={inDialog} />
    </div>
  );

  return inDialog ? (
    <ProviderReviewsDialog title={title}>{body}</ProviderReviewsDialog>
  ) : (
    <main className="mx-auto w-full max-w-[1200px] px-4 pt-7 pb-16 sm:px-6 md:pt-16 short:pt-7">
      <header className="grid gap-x-12 gap-y-2.5 md:grid-cols-2 md:items-start md:gap-y-4">
        <h1 className={TITLE}>{title}</h1>
        <p className="max-w-[46ch] text-[15px] leading-relaxed text-fg-2 md:pt-2 md:text-xl short:pt-0 short:text-[15px]">
          Accepted reviews from people sharing their experience with {provider.name}.
        </p>
      </header>
      {body}
    </main>
  );
}

export async function ProviderReviewsView({
  id,
  params,
  inDialog,
}: {
  id: string;
  params: SearchParams;
  inDialog: boolean;
}) {
  const { provider, databaseUnavailable } = await loadProviderOverview(id);
  if (databaseUnavailable) return <ReviewsUnavailable inDialog={inDialog} />;
  if (!provider) {
    if (inDialog) return <ProviderNotFound />;
    notFound();
  }
  const view = Array.isArray(params.view) ? params.view[0] : params.view;
  if (view === "write") {
    return <ProviderReviewWriteView provider={provider} inDialog={inDialog} />;
  }

  const topic = parseReviewTopic(params.topic);
  const showCount = parseReviewShowCount(params.show);
  let result: ProviderReviewPage;
  try {
    result = await loadProviderReviews(provider.id, { topic, take: showCount });
  } catch (error) {
    console.error("Failed to load provider reviews:", describeError(error).message);
    return <ReviewsUnavailable inDialog={inDialog} providerName={provider.name} />;
  }
  return <ReviewsContent provider={provider} result={result} topic={topic} showCount={showCount} inDialog={inDialog} />;
}
