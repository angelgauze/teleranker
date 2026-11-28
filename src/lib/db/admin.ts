import type { PrismaClient } from "../../generated/prisma/client";
import { getPrismaClient } from "./client";

/** What is waiting for the team, for the admin header ("Reviews 12", "Reports 3"). */
export async function loadAdminCounts(db: PrismaClient = getPrismaClient()): Promise<{ reviews: number; reports: number }> {
  const [reviews, reports] = await Promise.all([
    db.review.count({ where: { status: "PENDING" } }),
    db.promoReport.count({ where: { status: "OPEN" } }),
  ]);
  return { reviews, reports };
}
