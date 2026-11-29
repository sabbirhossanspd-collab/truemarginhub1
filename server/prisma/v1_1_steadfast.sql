-- V1.1 Migration: Add Steadfast Courier API & Webhook fields
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "steadfastApiKey" TEXT,
  ADD COLUMN IF NOT EXISTS "steadfastSecretKey" TEXT,
  ADD COLUMN IF NOT EXISTS "steadfastWebhookToken" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "User_steadfastWebhookToken_key" ON "User"("steadfastWebhookToken");

ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "consignmentId" TEXT;

CREATE INDEX IF NOT EXISTS "Order_userId_consignmentId_idx" ON "Order"("userId", "consignmentId");
