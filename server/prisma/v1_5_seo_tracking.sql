-- V1.5 Migration: Extend SystemSetting with SEO & Meta Pixel / GA4 Tracking fields
ALTER TABLE "SystemSetting"
  ADD COLUMN IF NOT EXISTS "seoTitle" TEXT NOT NULL DEFAULT 'TrueMarginHub — True Net Profit Calculator for F-Commerce',
  ADD COLUMN IF NOT EXISTS "seoDescription" TEXT NOT NULL DEFAULT 'Calculate your true net profit in BDT for Bangladeshi F-Commerce & E-Commerce. Sync Steadfast, Pathao, RedX & Paperfly COD orders, COGS, return losses, and Meta ad spend in real time.',
  ADD COLUMN IF NOT EXISTS "ogImageUrl" TEXT NOT NULL DEFAULT 'https://www.truemarginhub.store/og-image.png?v=3',
  ADD COLUMN IF NOT EXISTS "metaPixelId" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "ga4MeasurementId" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "googleSiteVerification" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "facebookDomainVerification" TEXT NOT NULL DEFAULT '';
