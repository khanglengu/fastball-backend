-- AlterTable
ALTER TABLE "MatchResponse" ADD COLUMN     "guestNames" JSONB,
ADD COLUMN     "guests" INTEGER NOT NULL DEFAULT 0;
