-- What a menu needs: a group, a description and Arabic texts
CREATE TYPE "ItemCategory" AS ENUM ('CAKE', 'CROISSANT', 'PETIT_FOUR', 'OTHER');

ALTER TABLE "Item"
  ADD COLUMN "nameAr" TEXT,
  ADD COLUMN "description" TEXT,
  ADD COLUMN "descriptionAr" TEXT,
  ADD COLUMN "category" "ItemCategory" NOT NULL DEFAULT 'CAKE';
