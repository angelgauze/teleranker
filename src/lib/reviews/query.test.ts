import { describe, expect, it } from "vitest";
import {
  parseReviewShowCount,
  parseReviewTopic,
  reviewShowMoreHref,
  reviewTopicHref,
  reviewWriteHref,
} from "./query";

describe("review query parameters", () => {
  it("accepts only known topics", () => {
    expect(parseReviewTopic("SIGNAL")).toBe("SIGNAL");
    expect(parseReviewTopic(["SPEED", "SIGNAL"])).toBe("SPEED");
    expect(parseReviewTopic("INVALID")).toBeUndefined();
    expect(parseReviewTopic(undefined)).toBeUndefined();
  });

  it("uses the shared bounded page size", () => {
    expect(parseReviewShowCount(undefined)).toBe(24);
    expect(parseReviewShowCount("30")).toBe(48);
    expect(parseReviewShowCount("100000")).toBe(2400);
  });

  it("builds topic links without carrying the current page count", () => {
    expect(reviewTopicHref("dito", "SERVICE")).toBe("/providers/dito/reviews?topic=SERVICE");
    expect(reviewTopicHref("dito")).toBe("/providers/dito/reviews");
    expect(reviewWriteHref("dito")).toBe("/providers/dito/reviews?view=write");
  });

  it("keeps the active topic when showing the next batch and stops at the limit", () => {
    expect(reviewShowMoreHref("dito", "SIGNAL", 24)).toBe(
      "/providers/dito/reviews?topic=SIGNAL&show=48",
    );
    expect(reviewShowMoreHref("dito", undefined, 2400)).toBeUndefined();
  });
});
