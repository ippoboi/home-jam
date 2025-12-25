-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "isSyncEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastSyncedPosition" INTEGER NOT NULL DEFAULT 0;
