-- V1.2 Migration: Add CourierIntegration table & Order trackingCode index
CREATE TABLE IF NOT EXISTS "CourierIntegration" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "credentials" JSONB NOT NULL,
    "webhookToken" TEXT NOT NULL,
    "isConnected" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourierIntegration_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CourierIntegration_webhookToken_key" ON "CourierIntegration"("webhookToken");
CREATE UNIQUE INDEX IF NOT EXISTS "CourierIntegration_userId_provider_key" ON "CourierIntegration"("userId", "provider");
CREATE INDEX IF NOT EXISTS "CourierIntegration_userId_idx" ON "CourierIntegration"("userId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CourierIntegration_userId_fkey'
  ) THEN
    ALTER TABLE "CourierIntegration"
      ADD CONSTRAINT "CourierIntegration_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "Order_userId_trackingCode_idx" ON "Order"("userId", "trackingCode");
