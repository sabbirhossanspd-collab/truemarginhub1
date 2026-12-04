import { Request, Response, Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'

const router = Router()

export const DEFAULT_SYSTEM_SETTINGS = {
  announcementText: '',
  announcementEnabled: false,
  defaultUsdBdtRate: 126.5,
  defaultCodFeePct: 1.0,
}

// GET /api/settings/public
router.get(
  '/public',
  asyncHandler(async (_req: Request, res: Response) => {
    try {
      const setting = await prisma.systemSetting.findUnique({ where: { id: 'global' } })
      if (!setting) {
        res.json(DEFAULT_SYSTEM_SETTINGS)
        return
      }
      res.json({
        announcementText: setting.announcementText,
        announcementEnabled: setting.announcementEnabled,
        defaultUsdBdtRate: setting.defaultUsdBdtRate,
        defaultCodFeePct: setting.defaultCodFeePct,
        updatedAt: setting.updatedAt,
      })
    } catch {
      res.json(DEFAULT_SYSTEM_SETTINGS)
    }
  }),
)

export default router
