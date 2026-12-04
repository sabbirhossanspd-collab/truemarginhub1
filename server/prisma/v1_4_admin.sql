-- V1.4 Migration: Admin Panel (User roles/plans/status, CourierSyncLog, SystemSetting, RLS)

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'user',
  ADD COLUMN IF NOT EXISTS "plan" TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3);

-- Promote primary admin account if already registered
UPDATE "User"
SET "role" = 'admin'
WHERE LOWER("email") = 'sabbirhossanspd@gmail.com';

-- Courier CSV Upload & API Sync Audit Logs
CREATE TABLE IF NOT EXISTS "CourierSyncLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "courier" TEXT NOT NULL,
    "rowCount" INTEGER NOT NULL DEFAULT 0,
    "updatedCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourierSyncLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CourierSyncLog_userId_createdAt_idx" ON "CourierSyncLog"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "CourierSyncLog_createdAt_idx" ON "CourierSyncLog"("createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CourierSyncLog_userId_fkey'
  ) THEN
    ALTER TABLE "CourierSyncLog"
      ADD CONSTRAINT "CourierSyncLog_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- Global System Settings (Banner + Calculator Presets)
CREATE TABLE IF NOT EXISTS "SystemSetting" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "announcementText" TEXT NOT NULL DEFAULT '',
    "announcementEnabled" BOOLEAN NOT NULL DEFAULT false,
    "defaultUsdBdtRate" DOUBLE PRECISION NOT NULL DEFAULT 126.5,
    "defaultCodFeePct" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("id")
);

INSERT INTO "SystemSetting" ("id", "announcementText", "announcementEnabled", "defaultUsdBdtRate", "defaultCodFeePct", "updatedAt")
VALUES ('global', '', false, 126.5, 1.0, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- Row-Level Security hardening (protects PostgREST/anon access while Prisma server role operates server-side)
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Expense" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CourierIntegration" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CourierSyncLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SystemSetting" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read global system settings" ON "SystemSetting";
CREATE POLICY "Public read global system settings"
  ON "SystemSetting"
  FOR SELECT
  USING (true);
