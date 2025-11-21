-- AlterTable
ALTER TABLE "User" ADD COLUMN     "transcriptUrl" TEXT,
ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false;
