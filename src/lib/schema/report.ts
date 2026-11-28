import { z } from "zod";

/**
 * A visitor's report that a promo's details are wrong (AGENTS.md section 3,
 * "Reporting a wrong promo detail"). Values only: no free text, name or
 * contact details. A report never changes the promo; an admin re-checks the
 * official source.
 *
 * Each reason asks only for the value it needs:
 * - PRICE: the price seen, in pesos (stored as centavos).
 * - DATA_VALIDITY: the GB and/or days seen; at least one.
 * - COMPATIBILITY: which phone support was seen.
 * - UNAVAILABLE: nothing more.
 */

export const REPORT_REASONS = ["PRICE", "DATA_VALIDITY", "COMPATIBILITY", "UNAVAILABLE"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_SEEN_WHERE = ["PROVIDER_SITE", "APP_SMS", "STORE"] as const;
export type ReportSeenWhere = (typeof REPORT_SEEN_WHERE)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  PRICE: "Price",
  DATA_VALIDITY: "Data or validity",
  COMPATIBILITY: "4G/5G support",
  UNAVAILABLE: "No longer offered",
};

export const REPORT_SEEN_WHERE_LABELS: Record<ReportSeenWhere, string> = {
  PROVIDER_SITE: "Provider's site",
  APP_SMS: "App or SMS",
  STORE: "Store",
};

/** Phone support a visitor can report: the two values the site distinguishes. */
export const REPORTABLE_COMPATIBILITY = ["FOUR_G_AND_FIVE_G", "FIVE_G"] as const;

/** Empty form fields arrive as "", which means "not given". */
const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess((value) => (value === "" || value === null ? undefined : value), z.coerce.number().pipe(schema).optional());

const base = {
  promoId: z.string().trim().min(1).max(64),
  seenWhere: z.enum(REPORT_SEEN_WHERE),
};

export const reportInputSchema = z
  .discriminatedUnion("reason", [
    z.object({
      ...base,
      reason: z.literal("PRICE"),
      seenPricePesos: z.coerce.number().positive().max(100_000).multipleOf(0.01),
    }),
    z.object({
      ...base,
      reason: z.literal("DATA_VALIDITY"),
      seenDataGb: optionalNumber(z.number().positive().max(10_000).multipleOf(0.01)),
      seenValidityDays: optionalNumber(z.number().int().positive().max(3_650)),
    }),
    z.object({
      ...base,
      reason: z.literal("COMPATIBILITY"),
      seenCompatibility: z.enum(REPORTABLE_COMPATIBILITY),
    }),
    z.object({ ...base, reason: z.literal("UNAVAILABLE") }),
  ])
  .refine((report) => report.reason !== "DATA_VALIDITY" || report.seenDataGb !== undefined || report.seenValidityDays !== undefined, {
    message: "Enter the data or the days you saw",
    path: ["seenDataGb"],
  });

export type ReportInput = z.infer<typeof reportInputSchema>;

/** Centavos from a peso amount, without floating-point drift (75.1 → 7510). */
export function pesosToCentavos(pesos: number): number {
  return Math.round(pesos * 100);
}
