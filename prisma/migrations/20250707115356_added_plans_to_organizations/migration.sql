/*
  Warnings:

  - You are about to drop the column `service` on the `License` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `License` table. All the data in the column will be lost.
  - Added the required column `planId` to the `License` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "PlanType" AS ENUM ('FREE', 'PRO', 'ENTERPRISE');

-- DropForeignKey
ALTER TABLE "License" DROP CONSTRAINT "License_organizationId_fkey";

-- AlterTable
ALTER TABLE "License" DROP COLUMN "service",
DROP COLUMN "type",
ADD COLUMN     "planId" TEXT NOT NULL;

-- DropEnum
DROP TYPE "LicenseType";

-- CreateTable
CREATE TABLE "Plan" (
    "id" TEXT NOT NULL,
    "service" "ServiceType" NOT NULL,
    "type" "PlanType" NOT NULL,
    "organizationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Plan" ADD CONSTRAINT "Plan_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "License" ADD CONSTRAINT "License_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
