/*
  Warnings:

  - You are about to drop the column `game` on the `PlayerStat` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "PlayerStat" DROP COLUMN "game",
ADD COLUMN     "gameId" TEXT;

-- AddForeignKey
ALTER TABLE "PlayerStat" ADD CONSTRAINT "PlayerStat_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE SET NULL ON UPDATE CASCADE;
