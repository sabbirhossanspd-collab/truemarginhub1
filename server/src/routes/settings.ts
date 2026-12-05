import { Request, Response, Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'

const router = Router()

export const DEFAULT_SYSTEM_SETTINGS = {
  announcementText: '',
  announcementEnabled: false,
  defaultUsdBdtRate: 126.5,
  defaultCodFeePct: 1.0,
  seoTitle: 'TrueMarginHub — True Net Profit Calculator for F-Commerce',
  seoDescription:
    'Calculate your true net profit in BDT for Bangladeshi F-Commerce & E-Commerce. Sync Steadfast, Pathao, RedX & Paperfly COD orders, COGS, return losses, and Meta ad spend in real time.',
  ogImageUrl: 'https://www.truemarginhub.store/og-image.png?v=3',
  metaPixelId: '',
  ga4MeasurementId: '',
  googleSiteVerification: '',
  facebookDomainVerification: '',
}

function withEnvFallbacks() {
  return {
    ...DEFAULT_SYSTEM_SETTINGS,
    metaPixelId: (process.env.VITE_META_PIXEL_ID || process.env.META_PIXEL_ID || '').trim(),
    ga4MeasurementId: (process.env.VITE_GA4_ID || process.env.GA4_MEASUREMENT_ID || '').trim(),
  }
}

// GET /api/settings/public
router.get(
  '/public',
  asyncHandler(async (_req: Request, res: Response) => {
    const fallback = withEnvFallbacks()
    try {
      const setting = await prisma.systemSetting.findUnique({ where: { id: 'global' } })
      if (!setting) {
        res.json(fallback)
        return
      }
      res.json({
        announcementText: setting.announcementText,
        announcementEnabled: setting.announcementEnabled,
        defaultUsdBdtRate: setting.defaultUsdBdtRate,
        defaultCodFeePct: setting.defaultCodFeePct,
        seoTitle: setting.seoTitle || fallback.seoTitle,
        seoDescription: setting.seoDescription || fallback.seoDescription,
        ogImageUrl: setting.ogImageUrl || fallback.ogImageUrl,
        metaPixelId: setting.metaPixelId || fallback.metaPixelId,
        ga4MeasurementId: setting.ga4MeasurementId || fallback.ga4MeasurementId,
        googleSiteVerification: setting.googleSiteVerification || '',
        facebookDomainVerification: setting.facebookDomainVerification || '',
        updatedAt: setting.updatedAt,
      })
    } catch {
      res.json(fallback)
    }
  }),
)

export default router
