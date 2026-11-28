import { describe, expect, it } from "vitest";
import { pesosToCentavos, reportInputSchema } from "./report";

const base = { promoId: "promo-1", seenWhere: "PROVIDER_SITE" };

describe("reportInputSchema", () => {
  it("accepts a price report and reads the peso amount from a form string", () => {
    const report = reportInputSchema.parse({ ...base, reason: "PRICE", seenPricePesos: "75" });
    expect(report).toMatchObject({ reason: "PRICE", seenPricePesos: 75 });
  });

  it("rejects a missing, zero or over-precise price", () => {
    expect(reportInputSchema.safeParse({ ...base, reason: "PRICE" }).success).toBe(false);
    expect(reportInputSchema.safeParse({ ...base, reason: "PRICE", seenPricePesos: 0 }).success).toBe(false);
    expect(reportInputSchema.safeParse({ ...base, reason: "PRICE", seenPricePesos: 75.123 }).success).toBe(false);
  });

  it("accepts data or validity with at least one value", () => {
    const daysOnly = reportInputSchema.parse({ ...base, reason: "DATA_VALIDITY", seenDataGb: "", seenValidityDays: "5" });
    expect(daysOnly).toMatchObject({ seenValidityDays: 5 });
    expect("seenDataGb" in daysOnly ? daysOnly.seenDataGb : undefined).toBeUndefined();
    expect(reportInputSchema.parse({ ...base, reason: "DATA_VALIDITY", seenDataGb: "10.5" })).toMatchObject({ seenDataGb: 10.5 });
  });

  it("rejects data or validity with neither value, or a fractional day count", () => {
    expect(reportInputSchema.safeParse({ ...base, reason: "DATA_VALIDITY", seenDataGb: "", seenValidityDays: "" }).success).toBe(false);
    expect(reportInputSchema.safeParse({ ...base, reason: "DATA_VALIDITY", seenValidityDays: "2.5" }).success).toBe(false);
  });

  it("accepts the two reportable kinds of phone support only", () => {
    expect(reportInputSchema.safeParse({ ...base, reason: "COMPATIBILITY", seenCompatibility: "FIVE_G" }).success).toBe(true);
    expect(reportInputSchema.safeParse({ ...base, reason: "COMPATIBILITY", seenCompatibility: "UNKNOWN" }).success).toBe(false);
  });

  it("accepts 'no longer offered' with no values", () => {
    expect(reportInputSchema.safeParse({ ...base, reason: "UNAVAILABLE" }).success).toBe(true);
  });

  it("requires where it was seen and a known reason", () => {
    expect(reportInputSchema.safeParse({ promoId: "promo-1", reason: "UNAVAILABLE" }).success).toBe(false);
    expect(reportInputSchema.safeParse({ ...base, reason: "OTHER" }).success).toBe(false);
  });

  it("collects no free text: unknown fields are dropped", () => {
    const report = reportInputSchema.parse({ ...base, reason: "UNAVAILABLE", details: "call me at 0917…" });
    expect(report).not.toHaveProperty("details");
  });
});

describe("pesosToCentavos", () => {
  it("converts without floating-point drift", () => {
    expect(pesosToCentavos(75)).toBe(7500);
    expect(pesosToCentavos(75.1)).toBe(7510);
    expect(pesosToCentavos(0.29)).toBe(29);
  });
});
