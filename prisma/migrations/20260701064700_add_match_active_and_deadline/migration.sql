-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "deadline" TIMESTAMP(3),
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;
