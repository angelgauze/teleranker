import type { PromoCompatibility } from "../schema/promo";
import type { ReportReason, ReportSeenWhere } from "../schema/report";
import { COMPATIBILITY_LABELS, formatGb, formatPeso } from "../ui/format";

/**
 * The one-line summary an admin reads in the reports queue
 * (docs/design.md, Admin): what we list, then what the visitor saw, then where.
 * "₱70 → ₱75 · seen on the provider's site". A value we don't list reads
 * "not listed", never zero.
 */

export interface ReportValues {
  priceCentavos: number | null;
  dataGb: number | null;
  validityDays: number | null;
  compatibility: PromoCompatibility | null;
}

const SEEN_WHERE_TEXT: Record<ReportSeenWhere, string> = {
  PROVIDER_SITE: "seen on the provider's site",
  APP_SMS: "seen in the app or an SMS",
  STORE: "seen in a store",
};

const days = (value: number) => `${value} day${value === 1 ? "" : "s"}`;
const orNotListed = (text: string | null) => text ?? "not listed";

/** "₱70 → ₱75", "10 GB → 8 GB, 7 days → 5 days", "4G and 5G → 5G only", "No longer offered". */
export function reportChange(reason: ReportReason, listed: ReportValues, seen: ReportValues): string {
  switch (reason) {
    case "PRICE":
      return `${orNotListed(listed.priceCentavos === null ? null : formatPeso(listed.priceCentavos))} → ${
        seen.priceCentavos === null ? "not given" : formatPeso(seen.priceCentavos)
      }`;
    case "DATA_VALIDITY": {
      const parts: string[] = [];
      if (seen.dataGb !== null) {
        parts.push(`${orNotListed(listed.dataGb === null ? null : formatGb(listed.dataGb))} → ${formatGb(seen.dataGb)}`);
      }
      if (seen.validityDays !== null) {
        parts.push(`${orNotListed(listed.validityDays === null ? null : days(listed.validityDays))} → ${days(seen.validityDays)}`);
      }
      return parts.join(", ") || "No values given";
    }
    case "COMPATIBILITY":
      return `${orNotListed(listed.compatibility === null ? null : COMPATIBILITY_LABELS[listed.compatibility])} → ${
        seen.compatibility === null ? "not given" : COMPATIBILITY_LABELS[seen.compatibility]
      }`;
    case "UNAVAILABLE":
      return "No longer offered";
  }
}

/** The full line: the change, then where it was seen. */
export function reportSummary(reason: ReportReason, seenWhere: ReportSeenWhere, listed: ReportValues, seen: ReportValues): string {
  return `${reportChange(reason, listed, seen)} · ${SEEN_WHERE_TEXT[seenWhere]}`;
}
