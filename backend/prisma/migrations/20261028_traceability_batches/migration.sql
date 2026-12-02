-- Additive only: existing products, users and orders are preserved.
CREATE TABLE IF NOT EXISTS "TraceBatch" (
  "id" TEXT PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE,
  "productId" INTEGER NOT NULL REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "originName" TEXT NOT NULL,
  "originArea" TEXT NOT NULL,
  "harvestDate" TIMESTAMP(3),
  "bestBefore" TIMESTAMP(3),
  "quantity" DECIMAL(12,3),
  "unit" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "publishedAt" TIMESTAMP(3),
  "createdBy" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TraceBatch_status_check" CHECK ("status" IN ('ACTIVE','ON_HOLD','WITHDRAWN')),
  CONSTRAINT "TraceBatch_quantity_check" CHECK ("quantity" IS NULL OR "quantity" > 0)
);
CREATE TABLE IF NOT EXISTS "TraceEvent" (
  "id" TEXT PRIMARY KEY,
  "batchId" TEXT NOT NULL REFERENCES "TraceBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "stage" TEXT NOT NULL,
  "occurredAt" TIMESTAMP(3) NOT NULL,
  "location" TEXT NOT NULL,
  "note" TEXT,
  "actorId" INTEGER NOT NULL,
  "actorRole" TEXT NOT NULL,
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "TraceBatch_productId_createdAt_idx" ON "TraceBatch"("productId","createdAt");
CREATE INDEX IF NOT EXISTS "TraceEvent_batchId_occurredAt_idx" ON "TraceEvent"("batchId","occurredAt");
-- Public access goes through the redacted API, not direct Supabase table reads.
ALTER TABLE "TraceBatch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TraceEvent" ENABLE ROW LEVEL SECURITY;
