CREATE TYPE "Receive" AS ENUM ('PICKUP', 'DELIVERY');

-- Orders made before this were all deliveries
ALTER TABLE "Order" ADD COLUMN "receive" "Receive" NOT NULL DEFAULT 'DELIVERY',
ADD COLUMN "neededOn" DATE;
