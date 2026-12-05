import { Router, Response } from 'express'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { authMiddleware, AuthRequest } from '../middleware/auth.js'
import { adminMiddleware } from '../middleware/admin.js'
import { DEFAULT_SYSTEM_SETTINGS } from './settings.js'

const router = Router()
router.use(authMiddleware, adminMiddleware)

const updateUserSchema = z.object({
  plan: z.enum(['free', 'beta', 'pro']).optional(),
  status: z.enum(['active', 'suspended']).optional(),
  role: z.enum(['user', 'admin']).optional(),
})

const updateSettingsSchema = z.object({
  announcementText: z.string().trim().max(300),
  announcementEnabled: z.boolean(),
  defaultUsdBdtRate: z.coerce.number().min(50).max(500),
  defaultCodFeePct: z.coerce.number().min(0).max(15),
  seoTitle: z.string().trim().min(1, 'SEO Title is required').max(120),
  seoDescription: z.string().trim().min(1, 'SEO Description is required').max(320),
  ogImageUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || /^https?:\/\/.+|^\/.+/.test(v), 'Must be a valid http(s) URL or /path'),
  metaPixelId: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{5,25}$/.test(v), 'Meta Pixel ID must contain digits only (5-25 digits)'),
  ga4MeasurementId: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => v === '' || /^(G|AW|GT)-[A-Z0-9]{4,20}$/.test(v), 'GA4 Measurement ID must look like G-XXXXXXXXXX'),
  googleSiteVerification: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[a-zA-Z0-9_-]{8,128}$/.test(v), 'Invalid Google verification token format'),
  facebookDomainVerification: z
    .string()
    .trim()
    .refine((v) => v === '' || /^[a-zA-Z0-9_-]{8,128}$/.test(v), 'Invalid Facebook domain verification token format'),
})

function resolveAuthProvider(u: { googleId: string | null; passwordHash: string | null }): 'Google' | 'Email' | 'Google + Email' {
  if (u.googleId && u.passwordHash) return 'Google + Email'
  if (u.googleId) return 'Google'
  return 'Email'
}

// GET /api/admin/overview
router.get(
  '/overview',
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const [
      totalUsers,
      newUsersLast7d,
      totalCsvUploads,
      steadfastConnectedCount,
      courierIntegrationCount,
      recentUsersRaw,
      recentActivityRaw,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
      prisma.courierSyncLog.count({ where: { source: 'CSV_UPLOAD' } }),
      prisma.user.count({
        where: {
          AND: [{ steadfastApiKey: { not: null } }, { steadfastApiKey: { not: '' } }],
        },
      }),
      prisma.courierIntegration.count({ where: { isConnected: true } }),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          email: true,
          businessName: true,
          googleId: true,
          passwordHash: true,
          plan: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.courierSyncLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          user: { select: { email: true, businessName: true } },
        },
      }),
    ])

    res.json({
      kpis: {
        totalUsers,
        newUsersLast7d,
        totalCsvUploads,
        activeCourierConnections: steadfastConnectedCount + courierIntegrationCount,
      },
      recentUsers: recentUsersRaw.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        businessName: u.businessName,
        authProvider: resolveAuthProvider(u),
        plan: u.plan,
        status: u.status,
        createdAt: u.createdAt,
      })),
      recentActivity: recentActivityRaw.map((l) => ({
        id: l.id,
        userEmail: l.user.email,
        businessName: l.user.businessName,
        source: l.source,
        courier: l.courier,
        rowCount: l.rowCount,
        updatedCount: l.updatedCount,
        status: l.status,
        errorMessage: l.errorMessage,
        createdAt: l.createdAt,
      })),
    })
  }),
)

// GET /api/admin/users
router.get(
  '/users',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const plan = typeof req.query.plan === 'string' && req.query.plan !== 'all' ? req.query.plan : undefined
    const status = typeof req.query.status === 'string' && req.query.status !== 'all' ? req.query.status : undefined
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 15))
    const skip = (page - 1) * limit

    const where: Prisma.UserWhereInput = {
      ...(plan ? { plan } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { businessName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    }

    const [total, usersRaw] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          businessName: true,
          role: true,
          plan: true,
          status: true,
          googleId: true,
          passwordHash: true,
          steadfastApiKey: true,
          createdAt: true,
          lastLoginAt: true,
          _count: {
            select: {
              orders: true,
              syncLogs: true,
              courierIntegrations: true,
            },
          },
        },
      }),
    ])

    const userIds = usersRaw.map((u) => u.id)
    const uploadCounts =
      userIds.length > 0
        ? await prisma.courierSyncLog.groupBy({
            by: ['userId', 'source'],
            where: { userId: { in: userIds } },
            _count: { _all: true },
          })
        : []

    const usageMap = new Map<string, { csvUploads: number; apiSyncs: number }>()
    for (const row of uploadCounts) {
      const current = usageMap.get(row.userId) ?? { csvUploads: 0, apiSyncs: 0 }
      if (row.source === 'CSV_UPLOAD') current.csvUploads = row._count._all
      else if (row.source === 'API_SYNC') current.apiSyncs = row._count._all
      usageMap.set(row.userId, current)
    }

    res.json({
      users: usersRaw.map((u) => {
        const usage = usageMap.get(u.id) ?? { csvUploads: 0, apiSyncs: 0 }
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          businessName: u.businessName,
          role: u.role,
          plan: u.plan,
          status: u.status,
          authProvider: resolveAuthProvider(u),
          createdAt: u.createdAt,
          lastLoginAt: u.lastLoginAt,
          usage: {
            orders: u._count.orders,
            csvUploads: usage.csvUploads,
            apiSyncs: usage.apiSyncs,
            connectedCouriers: u._count.courierIntegrations + (u.steadfastApiKey ? 1 : 0),
          },
        }
      }),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  }),
)

// PATCH /api/admin/users/:id
router.patch(
  '/users/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const parsed = updateUserSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
      return
    }

    const id = String(req.params.id)
    if (id === req.userId && (parsed.data.status === 'suspended' || parsed.data.role === 'user')) {
      res.status(400).json({ error: 'You cannot suspend or remove admin role from your own active session.' })
      return
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(parsed.data.plan !== undefined ? { plan: parsed.data.plan } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        businessName: true,
        role: true,
        plan: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
      },
    })

    res.json({ user: updated })
  }),
)

// GET /api/admin/logs
router.get(
  '/logs',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const source =
      typeof req.query.source === 'string' && req.query.source !== 'ALL' ? req.query.source : undefined
    const status =
      typeof req.query.status === 'string' && req.query.status !== 'ALL' ? req.query.status : undefined
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(50, Math.max(10, Number(req.query.limit) || 25))
    const skip = (page - 1) * limit

    const where: Prisma.CourierSyncLogWhereInput = {
      ...(source ? { source } : {}),
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { courier: { contains: search, mode: 'insensitive' } },
              { errorMessage: { contains: search, mode: 'insensitive' } },
              { user: { email: { contains: search, mode: 'insensitive' } } },
              { user: { businessName: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    }

    const [total, logs] = await Promise.all([
      prisma.courierSyncLog.count({ where }),
      prisma.courierSyncLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { email: true, name: true, businessName: true } },
        },
      }),
    ])

    res.json({
      logs: logs.map((l) => ({
        id: l.id,
        userId: l.userId,
        userEmail: l.user.email,
        businessName: l.user.businessName,
        source: l.source,
        courier: l.courier,
        rowCount: l.rowCount,
        updatedCount: l.updatedCount,
        status: l.status,
        errorMessage: l.errorMessage,
        createdAt: l.createdAt,
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    })
  }),
)

// GET /api/admin/settings
router.get(
  '/settings',
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const setting = await prisma.systemSetting.findUnique({ where: { id: 'global' } })
    res.json({ settings: setting || { id: 'global', ...DEFAULT_SYSTEM_SETTINGS } })
  }),
)

// PUT /api/admin/settings
router.put(
  '/settings',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const parsed = updateSettingsSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
      return
    }

    const saved = await prisma.systemSetting.upsert({
      where: { id: 'global' },
      update: parsed.data,
      create: { id: 'global', ...parsed.data },
    })

    res.json({ settings: saved })
  }),
)

export default router
