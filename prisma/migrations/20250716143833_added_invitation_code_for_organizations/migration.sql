/*
  Warnings:

  - A unique constraint covering the columns `[invitationCode]` on the table `Organization` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "invitationCode" TEXT,
ADD COLUMN     "invitationCodeExpiresAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_invitationCode_key" ON "Organization"("invitationCode");
