import { describe, expect, it } from "vitest";
import { reportChange, reportSummary, type ReportValues } from "./report-text";

const listed: ReportValues = { priceCentavos: 7000, dataGb: 10, validityDays: 7, compatibility: "FOUR_G_AND_FIVE_G" };
const none: ReportValues = { priceCentavos: null, dataGb: null, validityDays: null, compatibility: null };

describe("report summary", () => {
  it("shows the listed price, the seen price and where it was seen", () => {
    expect(reportSummary("PRICE", "PROVIDER_SITE", listed, { ...none, priceCentavos: 7500 })).toBe(
      "₱70 → ₱75 · seen on the provider's site",
    );
  });

  it("shows only the data or validity values the visitor gave", () => {
    expect(reportChange("DATA_VALIDITY", listed, { ...none, validityDays: 5 })).toBe("7 days → 5 days");
    expect(reportChange("DATA_VALIDITY", listed, { ...none, dataGb: 8, validityDays: 1 })).toBe("10 GB → 8 GB, 7 days → 1 day");
  });

  it("says 'not listed' for a value we don't list, never zero", () => {
    expect(reportChange("DATA_VALIDITY", { ...listed, dataGb: null }, { ...none, dataGb: 5 })).toBe("not listed → 5 GB");
  });

  it("names phone support in words, and needs no values for 'no longer offered'", () => {
    expect(reportChange("COMPATIBILITY", listed, { ...none, compatibility: "FIVE_G" })).toBe("4G and 5G → 5G only");
    expect(reportSummary("UNAVAILABLE", "STORE", listed, none)).toBe("No longer offered · seen in a store");
  });
});
