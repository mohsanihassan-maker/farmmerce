ALTER TABLE "Product" ADD COLUMN "availableFrom" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN "deliveryPreference" TEXT NOT NULL DEFAULT 'TOGETHER';
CREATE TABLE "OrderDelivery" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" INTEGER NOT NULL,
  "scheduledDate" TIMESTAMP(3) NOT NULL,
  "timeWindow" TEXT,
  "customerNote" TEXT,
  "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
  "createdBy" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OrderDelivery_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "OrderDeliveryItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "deliveryId" TEXT NOT NULL,
  "orderItemId" INTEGER NOT NULL,
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  CONSTRAINT "OrderDeliveryItem_deliveryId_fkey" FOREIGN KEY ("deliveryId") REFERENCES "OrderDelivery"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "OrderDeliveryItem_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "OrderDelivery_orderId_scheduledDate_idx" ON "OrderDelivery"("orderId", "scheduledDate");
CREATE UNIQUE INDEX "OrderDeliveryItem_deliveryId_orderItemId_key" ON "OrderDeliveryItem"("deliveryId", "orderItemId");
CREATE INDEX "OrderDeliveryItem_orderItemId_idx" ON "OrderDeliveryItem"("orderItemId");
ALTER TABLE "OrderDelivery" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OrderDeliveryItem" ENABLE ROW LEVEL SECURITY;
