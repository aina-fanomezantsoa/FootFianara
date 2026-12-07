-- AlterTable
ALTER TABLE "Division" ADD COLUMN     "ligue" BOOLEAN;

-- La division la plus haute reste celle de la page Ligue (décision 88).
UPDATE "Division" SET "ligue" = true WHERE "level" = (SELECT MIN("level") FROM "Division");

-- CreateIndex
CREATE UNIQUE INDEX "Division_ligue_key" ON "Division"("ligue");
