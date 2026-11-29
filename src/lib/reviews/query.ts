import { PAGE_SIZE, parseShowCount } from "../ui/paging";
import { REVIEW_TOPICS, type ReviewTopic } from "./topics";

type SearchValue = string | string[] | undefined;

function firstValue(value: SearchValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseReviewTopic(value: SearchValue): ReviewTopic | undefined {
  const candidate = firstValue(value);
  return REVIEW_TOPICS.find((topic) => topic === candidate);
}

export function parseReviewShowCount(value: SearchValue): number {
  return parseShowCount(firstValue(value));
}

export function reviewTopicHref(providerId: string, topic?: ReviewTopic): string {
  const query = new URLSearchParams();
  if (topic) query.set("topic", topic);
  const search = query.toString();
  return `/providers/${encodeURIComponent(providerId)}/reviews${search ? `?${search}` : ""}`;
}

export function reviewWriteHref(providerId: string): string {
  return `/providers/${encodeURIComponent(providerId)}/reviews?view=write`;
}

export function reviewShowMoreHref(
  providerId: string,
  topic: ReviewTopic | undefined,
  shown: number,
): string | undefined {
  const query = new URLSearchParams();
  if (topic) query.set("topic", topic);
  const nextShown = parseShowCount(String(shown + PAGE_SIZE));
  if (nextShown <= shown) return undefined;
  query.set("show", String(nextShown));
  return `/providers/${encodeURIComponent(providerId)}/reviews?${query.toString()}`;
}
