-- CreateEnum
CREATE TYPE "MatchResult" AS ENUM ('WIN', 'LOSE', 'DRAW');

-- CreateTable
CREATE TABLE "MatchSummary" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "result" "MatchResult" NOT NULL,
    "totalCost" DOUBLE PRECISION,
    "costPerPerson" DOUBLE PRECISION,
    "goingCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchSummary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MatchSummary_matchId_key" ON "MatchSummary"("matchId");

-- AddForeignKey
ALTER TABLE "MatchSummary" ADD CONSTRAINT "MatchSummary_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
