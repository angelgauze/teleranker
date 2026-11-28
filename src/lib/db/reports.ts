import type { PrismaClient } from "../../generated/prisma/client";
import type { PromoCompatibility } from "../schema/promo";
import { pesosToCentavos, type ReportInput, type ReportReason, type ReportSeenWhere } from "../schema/report";
import { validityToDays } from "../ranking/value";
import { getPrismaClient } from "./client";

/**
 * Visitors' reports that a promo's details are wrong. A report never changes
 * the promo: it stores what the visitor saw next to what the listing showed,
 * and an admin re-checks the official source.
 */

export type ReportStatus = "OPEN" | "FIXED" | "DISMISSED";

/** The values a promo showed, in the shape a report stores them. */
export interface ListedValues {
  priceCentavos: number;
  dataGb: number | null;
  validityDays: number | null;
  compatibility: PromoCompatibility;
}

export function listedValues(promo: {
  priceCentavos: number;
  dataKind: string;
  dataGb: { toNumber(): number } | number | null;
  validityValue: number | null;
  validityUnit: string | null;
  noExpiry: boolean;
  compatibility: PromoCompatibility;
}): ListedValues {
  const gb = promo.dataGb === null ? null : typeof promo.dataGb === "number" ? promo.dataGb : promo.dataGb.toNumber();
  return {
    priceCentavos: promo.priceCentavos,
    dataGb: promo.dataKind === "TOTAL" ? gb : null,
    validityDays: promo.noExpiry ? null : validityToDays(promo.validityValue ?? undefined, promo.validityUnit ?? undefined),
    compatibility: promo.compatibility,
  };
}

/**
 * Saves a validated report with a copy of the promo's listed values. Returns
 * null when the promo does not exist (or no longer does).
 */
export async function createReport(input: ReportInput, db: PrismaClient = getPrismaClient()): Promise<{ id: string } | null> {
  const promo = await db.promo.findUnique({
    where: { id: input.promoId },
    select: {
      priceCentavos: true,
      dataKind: true,
      dataGb: true,
      validityValue: true,
      validityUnit: true,
      noExpiry: true,
      compatibility: true,
    },
  });
  if (!promo) return null;
  const listed = listedValues(promo);
  return db.promoReport.create({
    data: {
      promoId: input.promoId,
      reason: input.reason,
      seenWhere: input.seenWhere,
      seenPriceCentavos: input.reason === "PRICE" ? pesosToCentavos(input.seenPricePesos) : null,
      seenDataGb: input.reason === "DATA_VALIDITY" ? (input.seenDataGb ?? null) : null,
      seenValidityDays: input.reason === "DATA_VALIDITY" ? (input.seenValidityDays ?? null) : null,
      seenCompatibility: input.reason === "COMPATIBILITY" ? input.seenCompatibility : null,
      listedPriceCentavos: listed.priceCentavos,
      listedDataGb: listed.dataGb,
      listedValidityDays: listed.validityDays,
      listedCompatibility: listed.compatibility,
    },
    select: { id: true },
  });
}

// --- Admin queue -----------------------------------------------------------

export const REPORT_TABS = ["OPEN", "FIXED", "DISMISSED"] as const;
export type ReportTab = (typeof REPORT_TABS)[number];

export interface AdminReportRow {
  id: string;
  promoId: string;
  promoName: string;
  providerName: string;
  /** The promo's own source, else the provider's promo page. */
  checkUrl: string | null;
  checkIsProviderPage: boolean;
  reason: ReportReason;
  seenWhere: ReportSeenWhere;
  seen: { priceCentavos: number | null; dataGb: number | null; validityDays: number | null; compatibility: PromoCompatibility | null };
  listed: ListedValues;
  status: ReportStatus;
  createdAt: Date;
  decidedAt: Date | null;
  decidedBy: string | null;
}

export interface ReportQueue {
  rows: AdminReportRow[];
  total: number;
  counts: Record<ReportTab, number>;
}

const toNumber = (value: { toNumber(): number } | null) => (value === null ? null : value.toNumber());

/** Open reports oldest first; Fixed and Dismissed newest decision first. */
export async function loadReportQueue(
  tab: ReportTab,
  options: { take: number; skip?: number },
  db: PrismaClient = getPrismaClient(),
): Promise<ReportQueue> {
  const orderBy = tab === "OPEN" ? [{ createdAt: "asc" as const }] : [{ decidedAt: "desc" as const }, { createdAt: "desc" as const }];
  const [rows, total, ...tabCounts] = await Promise.all([
    db.promoReport.findMany({
      where: { status: tab },
      orderBy,
      take: options.take,
      skip: options.skip ?? 0,
      include: { promo: { select: { name: true, sourceUrl: true, provider: { select: { name: true, promoPageUrl: true } } } } },
    }),
    db.promoReport.count({ where: { status: tab } }),
    ...REPORT_TABS.map((t) => db.promoReport.count({ where: { status: t } })),
  ]);
  return {
    rows: rows.map((row) => ({
      id: row.id,
      promoId: row.promoId,
      promoName: row.promo.name,
      providerName: row.promo.provider.name,
      checkUrl: row.promo.sourceUrl ?? row.promo.provider.promoPageUrl ?? null,
      checkIsProviderPage: !row.promo.sourceUrl && Boolean(row.promo.provider.promoPageUrl),
      reason: row.reason,
      seenWhere: row.seenWhere,
      seen: {
        priceCentavos: row.seenPriceCentavos,
        dataGb: toNumber(row.seenDataGb),
        validityDays: row.seenValidityDays,
        compatibility: row.seenCompatibility,
      },
      listed: {
        priceCentavos: row.listedPriceCentavos,
        dataGb: toNumber(row.listedDataGb),
        validityDays: row.listedValidityDays,
        compatibility: row.listedCompatibility,
      },
      status: row.status,
      createdAt: row.createdAt,
      decidedAt: row.decidedAt,
      decidedBy: row.decidedBy,
    })),
    total,
    counts: Object.fromEntries(REPORT_TABS.map((t, index) => [t, tabCounts[index]])) as Record<ReportTab, number>,
  };
}

export interface ReportDecisionUndo {
  id: string;
  status: ReportStatus;
  decidedAt: string | null;
  decidedBy: string | null;
}

/** Marks reports fixed or dismissed in one transaction; returns how they stood, for Undo. */
export async function decideReports(
  ids: string[],
  status: "FIXED" | "DISMISSED",
  decidedBy: string,
  now: Date = new Date(),
  db: PrismaClient = getPrismaClient(),
): Promise<ReportDecisionUndo[]> {
  if (ids.length === 0) return [];
  return db.$transaction(async (tx) => {
    const before = await tx.promoReport.findMany({
      where: { id: { in: ids } },
      select: { id: true, status: true, decidedAt: true, decidedBy: true },
    });
    await tx.promoReport.updateMany({ where: { id: { in: before.map((row) => row.id) } }, data: { status, decidedAt: now, decidedBy } });
    return before.map((row) => ({ ...row, decidedAt: row.decidedAt?.toISOString() ?? null }));
  });
}

export async function undoReportDecisions(previous: ReportDecisionUndo[], db: PrismaClient = getPrismaClient()): Promise<void> {
  if (previous.length === 0) return;
  await db.$transaction(
    previous.map((row) =>
      db.promoReport.update({
        where: { id: row.id },
        data: { status: row.status, decidedAt: row.decidedAt ? new Date(row.decidedAt) : null, decidedBy: row.decidedBy },
      }),
    ),
  );
}
