import { describe, expect, it } from "vitest";
import { AREAS, AREA_SOURCE, findArea, isAreaCode, searchAreas } from "./areas";
import { detectFlags } from "./flags";
import { REVIEW_TOPICS, REVIEW_TOPIC_LABELS } from "./topics";

describe("areas", () => {
  it("lists provinces and the cities outside a province, each with a unique 10-digit code", () => {
    const codes = AREAS.map((area) => area.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.every((code) => /^\d{10}$/.test(code))).toBe(true);
    expect(AREAS.filter((area) => area.kind === "province")).toHaveLength(82);
    expect(AREA_SOURCE).toMatch(/PSGC/);
  });

  it("includes the Metro Manila cities and keeps accents", () => {
    expect(AREAS.find((area) => area.name === "Quezon City")?.region).toMatch(/NCR/);
    expect(AREAS.some((area) => area.name === "City of Las Piñas")).toBe(true);
  });

  it("finds an area by code and rejects unknown codes", () => {
    const qc = AREAS.find((area) => area.name === "Quezon City")!;
    expect(findArea(qc.code)?.name).toBe("Quezon City");
    expect(findArea("0000000000")).toBeUndefined();
    expect(findArea(undefined)).toBeUndefined();
    expect(isAreaCode(qc.code)).toBe(true);
    expect(isAreaCode("Quezon City")).toBe(false);
  });

  it("searches by the start of the name first, ignoring case, accents and 'City of'", () => {
    expect(searchAreas("mak")[0]?.name).toBe("City of Makati");
    expect(searchAreas("las pinas")[0]?.name).toBe("City of Las Piñas");
    const quezon = searchAreas("quezon").map((area) => area.name);
    expect(quezon).toContain("Quezon City");
    expect(quezon).toContain("Quezon");
    expect(searchAreas("   ")).toEqual([]);
    expect(searchAreas("a", 3)).toHaveLength(3);
  });
});

describe("topics", () => {
  it("labels every topic with one short word", () => {
    for (const topic of REVIEW_TOPICS) expect(REVIEW_TOPIC_LABELS[topic]).toMatch(/^[A-Z][a-z]+$/);
  });
});

describe("detectFlags", () => {
  it("flags Philippine mobile numbers in common formats", () => {
    expect(detectFlags("Text 0917 123 4567 for load")).toEqual(["PHONE_NUMBER"]);
    expect(detectFlags("call +63 917-123-4567")).toEqual(["PHONE_NUMBER"]);
    expect(detectFlags("639171234567")).toEqual(["PHONE_NUMBER"]);
  });

  it("flags links", () => {
    expect(detectFlags("see https://example.com")).toEqual(["LINK"]);
    expect(detectFlags("visit www.cheapload")).toEqual(["LINK"]);
    expect(detectFlags("check promoshop.ph now")).toEqual(["LINK"]);
  });

  it("flags both when both are present", () => {
    expect(detectFlags("0917 123 4567 or example.com")).toEqual(["PHONE_NUMBER", "LINK"]);
  });

  it("leaves ordinary reviews alone", () => {
    expect(detectFlags("Strong 5G at home, ₱99 for 30 days, drops to 4G on the MRT.")).toEqual([]);
    expect(detectFlags("Bought it on Nov 26, 2026 and it worked. 10.5 GB lasted a week.")).toEqual([]);
  });
});
