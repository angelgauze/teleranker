import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaClient } from "../../generated/prisma/client";
import { AREAS } from "../reviews/areas";
import { reportInputSchema } from "../schema/report";
import { reviewInputSchema } from "../schema/review";
import { createReport, decideReports, loadReportQueue, undoReportDecisions } from "./reports";
import {
  createReview,
  decideReviews,
  loadProviderReviews,
  loadReviewQueue,
  loadReviewSummaries,
  undoReviewDecisions,
} from "./reviews";
import { testDatabaseName } from "./test-database";

/**
 * Reviews and promo reports against a real PostgreSQL database
 * (`pnpm test:db`). Every test clears the *_test database first. All records
 * are synthetic test data, not real reviews or provider promos.
 */

const testUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testUrl)("reviews and reports against PostgreSQL", () => {
  let db: PrismaClient;
  let promoId: string;

  const review = (overrides: Record<string, unknown> = {}) =>
    reviewInputSchema.parse({ providerId: "alpha", topic: "SIGNAL", body: "Steady 4G at home.", ...overrides });

  beforeAll(() => {
    testDatabaseName(testUrl!, process.env.DATABASE_URL);
    db = new PrismaClient({ adapter: new PrismaPg({ connectionString: testUrl! }) });
  });

  afterAll(async () => {
    await db?.$disconnect();
  });

  beforeEach(async () => {
    await db.promoReport.deleteMany();
    await db.review.deleteMany();
    await db.promo.deleteMany();
    await db.provider.deleteMany();
    for (const id of ["alpha", "beta"]) {
      await db.provider.create({ data: { id, name: id.toUpperCase(), promoPageUrl: `https://${id}.example.test/promos` } });
    }
    const promo = await db.promo.create({
      data: {
        providerId: "alpha",
        externalKey: "p1",
        name: "Test promo 70",
        priceCentavos: 7000,
        dataKind: "TOTAL",
        dataGb: 10,
        validityValue: 1,
        validityUnit: "WEEK",
        compatibility: "FOUR_G_AND_FIVE_G",
        sourceUrl: "https://alpha.example.test/promos/p1",
      },
    });
    promoId = promo.id;
  });

  it("saves a new review as pending, with flags, and keeps it off public pages", async () => {
    const area = AREAS[0].code;
    const { id } = await createReview(review({ areaCode: area, body: "Text 0917 123 4567 for cheap load" }), db);
    const row = await db.review.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({ status: "PENDING", areaCode: area, displayName: null, flags: ["PHONE_NUMBER"] });

    const summaries = await loadReviewSummaries(["alpha"], db);
    expect(summaries.get("alpha")).toEqual({ count: 0, latest: [] });
  });

  it("shows only accepted reviews publicly, newest first, with topic counts and no admin fields", async () => {
    const ids = [];
    for (const [topic, body] of [["SIGNAL", "one"], ["SPEED", "two"], ["SIGNAL", "three"]] as const) {
      ids.push((await createReview(review({ topic, body }), db)).id);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    await decideReviews(ids, "ACCEPTED", "Tester", new Date(), db);
    await createReview(review({ body: "still pending" }), db);

    const summary = (await loadReviewSummaries(["alpha", "beta"], db));
    expect(summary.get("alpha")!.count).toBe(3);
    expect(summary.get("alpha")!.latest.map((r) => r.body)).toEqual(["three", "two"]);
    expect(summary.get("beta")).toEqual({ count: 0, latest: [] });
    expect(Object.keys(summary.get("alpha")!.latest[0]).sort()).toEqual(["areaCode", "body", "createdAt", "displayName", "id", "topic"]);

    const signal = await loadProviderReviews("alpha", { topic: "SIGNAL", take: 10 }, db);
    expect(signal.total).toBe(2);
    expect(signal.topicCounts).toMatchObject({ SIGNAL: 2, SPEED: 1, SERVICE: 0 });
  });

  it("queues pending reviews oldest first, splits out flagged ones and counts every tab", async () => {
    const first = await createReview(review({ body: "first" }), db);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await createReview(review({ body: "see www.spam.example" }), db);

    const pending = await loadReviewQueue("PENDING", { take: 10 }, db);
    expect(pending.rows.map((r) => r.body)).toEqual(["first", "see www.spam.example"]);
    expect(pending.rows[0]).toMatchObject({ providerName: "ALPHA", status: "PENDING" });
    expect(pending.counts).toEqual({ PENDING: 2, FLAGGED: 1, ACCEPTED: 0, REJECTED: 0 });

    const flagged = await loadReviewQueue("FLAGGED", { take: 10 }, db);
    expect(flagged.rows.map((r) => r.flags)).toEqual([["LINK"]]);
    expect(first.id).toBeTruthy();
  });

  it("records who decided, and undo restores the earlier state exactly", async () => {
    const { id } = await createReview(review(), db);
    const when = new Date("2026-11-29T08:00:00Z");
    const undo = await decideReviews([id], "REJECTED", "Aeron", when, db);
    expect(await db.review.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: "REJECTED", decidedBy: "Aeron", decidedAt: when });

    await undoReviewDecisions(undo, db);
    expect(await db.review.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: "PENDING", decidedBy: null, decidedAt: null });
  });

  it("stores a report with the listed values, and refuses an unknown promo", async () => {
    const created = await createReport(reportInputSchema.parse({ promoId, reason: "PRICE", seenWhere: "PROVIDER_SITE", seenPricePesos: "75" }), db);
    const row = await db.promoReport.findUniqueOrThrow({ where: { id: created!.id } });
    expect(row).toMatchObject({ status: "OPEN", seenPriceCentavos: 7500, listedPriceCentavos: 7000, listedValidityDays: 7, listedCompatibility: "FOUR_G_AND_FIVE_G" });
    expect(row.listedDataGb?.toNumber()).toBe(10);

    expect(await createReport(reportInputSchema.parse({ promoId: "missing", reason: "UNAVAILABLE", seenWhere: "STORE" }), db)).toBeNull();
  });

  it("queues open reports with a source to check, and marks them fixed with undo", async () => {
    const { id } = (await createReport(reportInputSchema.parse({ promoId, reason: "DATA_VALIDITY", seenWhere: "APP_SMS", seenValidityDays: "5" }), db))!;
    const open = await loadReportQueue("OPEN", { take: 10 }, db);
    expect(open.rows[0]).toMatchObject({
      promoName: "Test promo 70",
      providerName: "ALPHA",
      checkUrl: "https://alpha.example.test/promos/p1",
      checkIsProviderPage: false,
      seen: { validityDays: 5, dataGb: null },
    });
    expect(open.counts).toEqual({ OPEN: 1, FIXED: 0, DISMISSED: 0 });

    const undo = await decideReports([id], "FIXED", "Aeron", new Date(), db);
    expect((await loadReportQueue("FIXED", { take: 10 }, db)).rows[0].decidedBy).toBe("Aeron");
    await undoReportDecisions(undo, db);
    expect((await db.promoReport.findUniqueOrThrow({ where: { id } })).status).toBe("OPEN");
  });
});
