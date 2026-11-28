import type { PrismaClient } from "../../generated/prisma/client";
import { detectFlags, type ReviewFlag } from "../reviews/flags";
import type { ReviewTopic } from "../reviews/topics";
import type { ReviewInput } from "../schema/review";
import { getPrismaClient } from "./client";

/**
 * Reviews of a provider's service (AGENTS.md section 3). New reviews wait as
 * PENDING; only ACCEPTED reviews are ever returned to public pages, and public
 * results never include flags, status or who decided.
 */

export type ReviewStatus = "PENDING" | "ACCEPTED" | "REJECTED";

/** What a public page may show about a review. */
export interface PublicReview {
  id: string;
  topic: ReviewTopic;
  areaCode: string | null;
  displayName: string | null;
  body: string;
  createdAt: Date;
}

const PUBLIC_FIELDS = { id: true, topic: true, areaCode: true, displayName: true, body: true, createdAt: true } as const;

/** Saves a validated review as PENDING, with its automatic flags. */
export async function createReview(input: ReviewInput, db: PrismaClient = getPrismaClient()): Promise<{ id: string }> {
  return db.review.create({
    data: {
      providerId: input.providerId,
      topic: input.topic,
      areaCode: input.areaCode ?? null,
      displayName: input.displayName ?? null,
      body: input.body,
      flags: detectFlags(`${input.displayName ?? ""} ${input.body}`),
    },
    select: { id: true },
  });
}

export interface ProviderReviewSummary {
  count: number;
  /** The two newest accepted reviews. */
  latest: PublicReview[];
}

/** Accepted-review count and the two newest, per provider, for the Providers page. */
export async function loadReviewSummaries(
  providerIds: string[],
  db: PrismaClient = getPrismaClient(),
): Promise<Map<string, ProviderReviewSummary>> {
  const summaries = new Map<string, ProviderReviewSummary>(providerIds.map((id) => [id, { count: 0, latest: [] }]));
  if (providerIds.length === 0) return summaries;
  const [counts, latest] = await Promise.all([
    db.review.groupBy({
      by: ["providerId"],
      where: { status: "ACCEPTED", providerId: { in: providerIds } },
      _count: { _all: true },
    }),
    Promise.all(
      providerIds.map((providerId) =>
        db.review.findMany({
          where: { status: "ACCEPTED", providerId },
          orderBy: { createdAt: "desc" },
          take: 2,
          select: PUBLIC_FIELDS,
        }),
      ),
    ),
  ]);
  for (const row of counts) summaries.get(row.providerId)!.count = row._count._all;
  providerIds.forEach((id, index) => (summaries.get(id)!.latest = latest[index]));
  return summaries;
}

export interface ProviderReviewPage {
  reviews: PublicReview[];
  /** Accepted reviews matching the topic filter. */
  total: number;
  /** Accepted reviews per topic, for the filter's counts. */
  topicCounts: Record<ReviewTopic, number>;
}

/** One provider's accepted reviews, newest first, optionally for one topic. */
export async function loadProviderReviews(
  providerId: string,
  options: { topic?: ReviewTopic; take: number; skip?: number },
  db: PrismaClient = getPrismaClient(),
): Promise<ProviderReviewPage> {
  const where = { providerId, status: "ACCEPTED" as const, ...(options.topic ? { topic: options.topic } : {}) };
  const [reviews, total, grouped] = await Promise.all([
    db.review.findMany({ where, orderBy: { createdAt: "desc" }, take: options.take, skip: options.skip ?? 0, select: PUBLIC_FIELDS }),
    db.review.count({ where }),
    db.review.groupBy({ by: ["topic"], where: { providerId, status: "ACCEPTED" }, _count: { _all: true } }),
  ]);
  const topicCounts = { SIGNAL: 0, SPEED: 0, SERVICE: 0, LOAD: 0, OTHER: 0 } as Record<ReviewTopic, number>;
  for (const row of grouped) topicCounts[row.topic] = row._count._all;
  return { reviews, total, topicCounts };
}

// --- Admin queue -----------------------------------------------------------

export const REVIEW_TABS = ["PENDING", "FLAGGED", "ACCEPTED", "REJECTED"] as const;
export type ReviewTab = (typeof REVIEW_TABS)[number];

export interface AdminReviewRow extends PublicReview {
  providerId: string;
  providerName: string;
  status: ReviewStatus;
  flags: ReviewFlag[];
  decidedAt: Date | null;
  decidedBy: string | null;
}

export interface ReviewQueue {
  rows: AdminReviewRow[];
  total: number;
  counts: Record<ReviewTab, number>;
}

function tabWhere(tab: ReviewTab) {
  if (tab === "FLAGGED") return { status: "PENDING" as const, NOT: { flags: { isEmpty: true } } };
  return { status: tab };
}

/** Pending and Flagged oldest first (first in, first out); Accepted and Rejected newest decision first. */
export async function loadReviewQueue(
  tab: ReviewTab,
  options: { take: number; skip?: number },
  db: PrismaClient = getPrismaClient(),
): Promise<ReviewQueue> {
  const orderBy =
    tab === "PENDING" || tab === "FLAGGED"
      ? [{ createdAt: "asc" as const }]
      : [{ decidedAt: "desc" as const }, { createdAt: "desc" as const }];
  const [rows, total, ...tabCounts] = await Promise.all([
    db.review.findMany({
      where: tabWhere(tab),
      orderBy,
      take: options.take,
      skip: options.skip ?? 0,
      include: { provider: { select: { name: true } } },
    }),
    db.review.count({ where: tabWhere(tab) }),
    ...REVIEW_TABS.map((t) => db.review.count({ where: tabWhere(t) })),
  ]);
  return {
    rows: rows.map((row) => ({
      id: row.id,
      providerId: row.providerId,
      providerName: row.provider.name,
      topic: row.topic,
      areaCode: row.areaCode,
      displayName: row.displayName,
      body: row.body,
      createdAt: row.createdAt,
      status: row.status,
      flags: row.flags,
      decidedAt: row.decidedAt,
      decidedBy: row.decidedBy,
    })),
    total,
    counts: Object.fromEntries(REVIEW_TABS.map((t, index) => [t, tabCounts[index]])) as Record<ReviewTab, number>,
  };
}

/** How a review stood before a decision, so the decision can be undone. */
export interface ReviewDecisionUndo {
  id: string;
  status: ReviewStatus;
  decidedAt: string | null;
  decidedBy: string | null;
}

/**
 * Accepts or rejects reviews in one transaction and returns how they stood
 * before, for Undo. Rejected reviews are kept, never deleted.
 */
export async function decideReviews(
  ids: string[],
  status: "ACCEPTED" | "REJECTED",
  decidedBy: string,
  now: Date = new Date(),
  db: PrismaClient = getPrismaClient(),
): Promise<ReviewDecisionUndo[]> {
  if (ids.length === 0) return [];
  return db.$transaction(async (tx) => {
    const before = await tx.review.findMany({
      where: { id: { in: ids } },
      select: { id: true, status: true, decidedAt: true, decidedBy: true },
    });
    await tx.review.updateMany({ where: { id: { in: before.map((row) => row.id) } }, data: { status, decidedAt: now, decidedBy } });
    return before.map((row) => ({ ...row, decidedAt: row.decidedAt?.toISOString() ?? null }));
  });
}

/** Puts reviews back exactly as they were before a decision. */
export async function undoReviewDecisions(previous: ReviewDecisionUndo[], db: PrismaClient = getPrismaClient()): Promise<void> {
  if (previous.length === 0) return;
  await db.$transaction(
    previous.map((row) =>
      db.review.update({
        where: { id: row.id },
        data: { status: row.status, decidedAt: row.decidedAt ? new Date(row.decidedAt) : null, decidedBy: row.decidedBy },
      }),
    ),
  );
}
