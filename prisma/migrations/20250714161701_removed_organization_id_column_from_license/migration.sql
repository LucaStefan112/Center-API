/*
  Warnings:

  - You are about to drop the column `organizationId` on the `License` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "RefreshToken_userId_idx";

-- AlterTable
ALTER TABLE "License" DROP COLUMN "organizationId";

-- CreateIndex
CREATE INDEX "RefreshToken_expiresAt_idx" ON "RefreshToken"("expiresAt");
