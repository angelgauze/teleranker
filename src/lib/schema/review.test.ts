import { describe, expect, it } from "vitest";
import { AREAS } from "../reviews/areas";
import { REVIEW_BODY_MAX_LENGTH, reviewInputSchema } from "./review";

const baseReview = {
  providerId: "smart",
  topic: "SIGNAL",
  body: "Signal is stable in my area.",
};

describe("reviewInputSchema", () => {
  it("accepts a review at the character limit", () => {
    const body = "a".repeat(REVIEW_BODY_MAX_LENGTH);
    expect(reviewInputSchema.safeParse({ ...baseReview, body }).success).toBe(true);
  });

  it("rejects a review over the character limit", () => {
    const body = "a".repeat(REVIEW_BODY_MAX_LENGTH + 1);
    expect(reviewInputSchema.safeParse({ ...baseReview, body }).success).toBe(false);
  });

  it("rejects an empty or whitespace-only body", () => {
    expect(reviewInputSchema.safeParse({ ...baseReview, body: "   " }).success).toBe(false);
  });

  it("treats a blank name as anonymous", () => {
    const result = reviewInputSchema.parse({ ...baseReview, displayName: "   " });
    expect(result.displayName).toBeUndefined();
  });

  it("treats a missing name as anonymous", () => {
    expect(reviewInputSchema.parse(baseReview).displayName).toBeUndefined();
  });

  it("keeps a provided name and trims it", () => {
    const result = reviewInputSchema.parse({ ...baseReview, displayName: "  Maria  " });
    expect(result.displayName).toBe("Maria");
  });

  it("rejects a provider-less review", () => {
    const { providerId: _providerId, ...rest } = baseReview;
    expect(reviewInputSchema.safeParse(rest).success).toBe(false);
  });

  it("requires one of the known topics", () => {
    const { topic: _topic, ...rest } = baseReview;
    expect(reviewInputSchema.safeParse(rest).success).toBe(false);
    expect(reviewInputSchema.safeParse({ ...baseReview, topic: "PRICE" }).success).toBe(false);
  });

  it("accepts an area from the list and treats a blank area as not given", () => {
    const code = AREAS[0].code;
    expect(reviewInputSchema.parse({ ...baseReview, areaCode: code }).areaCode).toBe(code);
    expect(reviewInputSchema.parse({ ...baseReview, areaCode: " " }).areaCode).toBeUndefined();
  });

  it("rejects an area that is not a listed PSGC code", () => {
    expect(reviewInputSchema.safeParse({ ...baseReview, areaCode: "Quezon City" }).success).toBe(false);
    expect(reviewInputSchema.safeParse({ ...baseReview, areaCode: "0000000000" }).success).toBe(false);
  });
});
