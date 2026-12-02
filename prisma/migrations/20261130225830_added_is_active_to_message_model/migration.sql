-- DropIndex
DROP INDEX "Message_invitationId_idx";

-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Message_invitationId_isActive_idx" ON "Message"("invitationId", "isActive");
