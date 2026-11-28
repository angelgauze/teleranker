-- Reviews: moderated (PENDING until ACCEPTED), with a topic, an optional area,
-- automatic flags and who decided. Existing reviews keep their visibility:
-- PUBLISHED becomes ACCEPTED, HIDDEN becomes REJECTED.

-- CreateEnum
CREATE TYPE "ReviewTopic" AS ENUM ('SIGNAL', 'SPEED', 'SERVICE', 'LOAD', 'OTHER');

-- CreateEnum
CREATE TYPE "ReviewFlag" AS ENUM ('PHONE_NUMBER', 'LINK');

-- CreateEnum
CREATE TYPE "ReportReason" AS ENUM ('PRICE', 'DATA_VALIDITY', 'COMPATIBILITY', 'UNAVAILABLE');

-- CreateEnum
CREATE TYPE "ReportSeenWhere" AS ENUM ('PROVIDER_SITE', 'APP_SMS', 'STORE');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'FIXED', 'DISMISSED');

-- AlterEnum: replace ReviewStatus, mapping the old values.
CREATE TYPE "ReviewStatus_new" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');
ALTER TABLE "Review" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Review" ALTER COLUMN "status" TYPE "ReviewStatus_new" USING (
  CASE "status"::text
    WHEN 'PUBLISHED' THEN 'ACCEPTED'
    WHEN 'HIDDEN' THEN 'REJECTED'
  END
)::"ReviewStatus_new";
DROP TYPE "ReviewStatus";
ALTER TYPE "ReviewStatus_new" RENAME TO "ReviewStatus";
ALTER TABLE "Review" ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- AlterTable: existing reviews get the topic OTHER; new ones must choose.
ALTER TABLE "Review" ADD COLUMN "topic" "ReviewTopic" NOT NULL DEFAULT 'OTHER',
ADD COLUMN "areaCode" VARCHAR(10),
ADD COLUMN "flags" "ReviewFlag"[] DEFAULT ARRAY[]::"ReviewFlag"[],
ADD COLUMN "decidedAt" TIMESTAMP(3),
ADD COLUMN "decidedBy" VARCHAR(40);
ALTER TABLE "Review" ALTER COLUMN "topic" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "Review_status_createdAt_idx" ON "Review"("status", "createdAt");

-- CreateTable
CREATE TABLE "PromoReport" (
    "id" TEXT NOT NULL,
    "promoId" TEXT NOT NULL,
    "reason" "ReportReason" NOT NULL,
    "seenWhere" "ReportSeenWhere" NOT NULL,
    "seenPriceCentavos" INTEGER,
    "seenDataGb" DECIMAL(10,2),
    "seenValidityDays" INTEGER,
    "seenCompatibility" "PromoCompatibility",
    "listedPriceCentavos" INTEGER NOT NULL,
    "listedDataGb" DECIMAL(10,2),
    "listedValidityDays" INTEGER,
    "listedCompatibility" "PromoCompatibility" NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "decidedAt" TIMESTAMP(3),
    "decidedBy" VARCHAR(40),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromoReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PromoReport_status_createdAt_idx" ON "PromoReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PromoReport_promoId_idx" ON "PromoReport"("promoId");

-- AddForeignKey
ALTER TABLE "PromoReport" ADD CONSTRAINT "PromoReport_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE CASCADE ON UPDATE CASCADE;
