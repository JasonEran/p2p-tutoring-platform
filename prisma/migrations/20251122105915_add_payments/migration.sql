-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "isPaid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "price" DECIMAL(65,30),
ADD COLUMN     "stripeSessionId" TEXT;
