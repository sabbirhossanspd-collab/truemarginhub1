import crypto from 'node:crypto'
import { Router, Response } from 'express'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { authMiddleware, AuthRequest } from '../middleware/auth.js'
import { recordCourierSyncLog } from '../utils/syncLogger.js'
import {
  COURIER_PROVIDERS,
  CourierApiError,
  CourierProvider,
  PaperflyCredentials,
  PathaoCredentials,
  PROVIDER_COURIER_NAME,
  RedxCredentials,
  buildWebhookUrl,
  fetchPaperflyOrderStatus,
  fetchPathaoOrderStatus,
  fetchRedxParcelStatus,
  issuePathaoToken,
  mapSteadfastDeliveryStatus,
  maskProviderCredentials,
  maskSecret,
  parseCourierProvider,
  verifyRedxToken,
} from '../utils/courierProviders.js'

const router = Router()
router.use(authMiddleware)

const PACKZY_BASE = 'https://portal.packzy.com/api/v1'

const connectSteadfastSchema = z.object({
  apiKey: z.string().trim().min(1, 'API Key is required'),
  secretKey: z.string().trim().min(1, 'Secret Key is required'),
})

const connectPathaoSchema = z.object({
  clientId: z.string().trim().min(1, 'Client ID is required'),
  clientSecret: z.string().trim().min(1, 'Client Secret is required'),
  username: z.string().trim().min(1, 'Username / Email is required'),
  password: z.string().min(1, 'Password is required'),
  webhookSecret: z.string().trim().optional(),
})

const connectRedxSchema = z.object({
  accessToken: z.string().trim().min(1, 'Access Token is required'),
})

const connectPaperflySchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  apiKey: z.string().trim().min(1, 'API Key is required'),
})

export { mapSteadfastDeliveryStatus }

async function callPackzy(path: string, apiKey: string, secretKey: string) {
  const res = await fetch(`${PACKZY_BASE}${path}`, {
    method: 'GET',
    headers: {
      'Api-Key': apiKey,
      'Secret-Key': secretKey,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  return { ok: res.ok, httpStatus: res.status, data }
}

function webhookPathForProvider(provider: CourierProvider): string {
  return provider.toLowerCase()
}

// GET /api/integrations/steadfast
router.get(
  '/steadfast',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: {
        steadfastApiKey: true,
        steadfastSecretKey: true,
        steadfastWebhookToken: true,
      },
    })

    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    const connected = Boolean(user.steadfastApiKey && user.steadfastSecretKey)
    res.json({
      connected,
      maskedApiKey: maskSecret(user.steadfastApiKey),
      hasSecretKey: Boolean(user.steadfastSecretKey),
      webhookUrl: buildWebhookUrl(req, 'steadfast', user.steadfastWebhookToken),
    })
  }),
)

// POST /api/integrations/steadfast
router.post(
  '/steadfast',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const parsed = connectSteadfastSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
      return
    }

    const { apiKey, secretKey } = parsed.data

    let balanceCheck: { ok: boolean; httpStatus: number; data: Record<string, unknown> }
    try {
      balanceCheck = await callPackzy('/get_balance', apiKey, secretKey)
    } catch (err) {
      res.status(502).json({
        error: `Could not reach Steadfast API: ${err instanceof Error ? err.message : 'Network error'}`,
      })
      return
    }

    const apiStatus = Number(balanceCheck.data.status ?? balanceCheck.httpStatus)
    if (!balanceCheck.ok || (balanceCheck.data.status !== undefined && apiStatus !== 200)) {
      res.status(400).json({
        error:
          (typeof balanceCheck.data.message === 'string' && balanceCheck.data.message) ||
          'Invalid Steadfast API credentials. Check Api-Key and Secret-Key.',
      })
      return
    }

    const existing = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: { steadfastWebhookToken: true },
    })

    const webhookToken = existing?.steadfastWebhookToken || crypto.randomBytes(24).toString('hex')

    await prisma.user.update({
      where: { id: req.userId! },
      data: {
        steadfastApiKey: apiKey,
        steadfastSecretKey: secretKey,
        steadfastWebhookToken: webhookToken,
      },
    })

    const currentBalance = Number(balanceCheck.data.current_balance ?? 0)
    res.json({
      connected: true,
      currentBalance,
      maskedApiKey: maskSecret(apiKey),
      webhookUrl: buildWebhookUrl(req, 'steadfast', webhookToken),
    })
  }),
)

// POST /api/integrations/steadfast/sync
router.post(
  '/steadfast/sync',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.userId!
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { steadfastApiKey: true, steadfastSecretKey: true },
    })

    if (!user?.steadfastApiKey || !user?.steadfastSecretKey) {
      res.status(400).json({ error: 'Steadfast API is not connected. Add your API credentials first.' })
      return
    }

    const apiKey = user.steadfastApiKey
    const secretKey = user.steadfastSecretKey

    const pendingOrders = await prisma.order.findMany({
      where: {
        userId,
        status: 'PENDING',
        OR: [{ consignmentId: { not: null } }, { orderNumber: { not: '' } }],
      },
      orderBy: { orderDate: 'desc' },
    })

    let updated = 0
    let deliveredUpdated = 0
    let returnedUpdated = 0

    const BATCH_SIZE = 5
    for (let i = 0; i < pendingOrders.length; i += BATCH_SIZE) {
      const batch = pendingOrders.slice(i, i + BATCH_SIZE)
      await Promise.all(
        batch.map(async (order) => {
          try {
            const endpoint = order.consignmentId
              ? `/status_by_cid/${encodeURIComponent(order.consignmentId)}`
              : `/status_by_invoice/${encodeURIComponent(order.orderNumber)}`

            const { ok, data } = await callPackzy(endpoint, apiKey, secretKey)
            if (!ok || typeof data.delivery_status !== 'string') return

            const nextStatus = mapSteadfastDeliveryStatus(data.delivery_status)
            if (nextStatus !== order.status) {
              await prisma.order.update({
                where: { id: order.id },
                data: { status: nextStatus },
              })
              updated++
              if (nextStatus === 'DELIVERED') deliveredUpdated++
              else if (nextStatus === 'RETURNED') returnedUpdated++
            }
          } catch {
            // Skip transient errors for individual orders
          }
        }),
      )
    }

    await recordCourierSyncLog({
      userId,
      source: 'API_SYNC',
      courier: 'Steadfast',
      rowCount: pendingOrders.length,
      updatedCount: updated,
      status: 'SUCCESS',
    })

    res.json({
      checked: pendingOrders.length,
      updated,
      deliveredUpdated,
      returnedUpdated,
    })
  }),
)

// GET /api/integrations/couriers — Pathao, RedX, Paperfly statuses
router.get(
  '/couriers',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const records = await prisma.courierIntegration.findMany({
      where: { userId: req.userId! },
    })

    const byProvider = new Map(records.map((r) => [r.provider, r]))

    const couriers = Object.fromEntries(
      COURIER_PROVIDERS.map((provider) => {
        const rec = byProvider.get(provider)
        return [
          provider,
          {
            provider,
            isConnected: Boolean(rec?.isConnected),
            maskedCredentials: rec ? maskProviderCredentials(provider, rec.credentials) : {},
            webhookUrl: buildWebhookUrl(req, webhookPathForProvider(provider), rec?.webhookToken ?? null),
            updatedAt: rec?.updatedAt?.toISOString() ?? null,
          },
        ]
      }),
    )

    res.json({ couriers })
  }),
)

// POST /api/integrations/couriers/:provider — Save & verify credentials
router.post(
  '/couriers/:provider',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const provider = parseCourierProvider(String(req.params.provider || ''))
    if (!provider) {
      res.status(400).json({ error: 'Unsupported courier provider. Use pathao, redx, or paperfly.' })
      return
    }

    const userId = req.userId!
    const existing = await prisma.courierIntegration.findUnique({
      where: { userId_provider: { userId, provider } },
      select: { webhookToken: true },
    })
    const webhookToken = existing?.webhookToken || crypto.randomBytes(24).toString('hex')

    let credentialsToStore: PathaoCredentials | RedxCredentials | PaperflyCredentials

    try {
      if (provider === 'PATHAO') {
        const parsed = connectPathaoSchema.safeParse(req.body)
        if (!parsed.success) {
          res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
          return
        }
        const { clientId, clientSecret, username, password, webhookSecret } = parsed.data
        const tokenRes = await issuePathaoToken({ clientId, clientSecret, username, password })
        credentialsToStore = {
          clientId,
          clientSecret,
          username,
          password,
          webhookSecret: webhookSecret || undefined,
          accessToken: tokenRes.accessToken,
          refreshToken: tokenRes.refreshToken,
          expiresAt: tokenRes.expiresAt,
        }
      } else if (provider === 'REDX') {
        const parsed = connectRedxSchema.safeParse(req.body)
        if (!parsed.success) {
          res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
          return
        }
        await verifyRedxToken(parsed.data.accessToken)
        credentialsToStore = { accessToken: parsed.data.accessToken }
      } else {
        const parsed = connectPaperflySchema.safeParse(req.body)
        if (!parsed.success) {
          res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
          return
        }
        credentialsToStore = {
          username: parsed.data.username,
          password: parsed.data.password,
          apiKey: parsed.data.apiKey,
        }
      }
    } catch (err) {
      if (err instanceof CourierApiError) {
        res.status(err.statusCode).json({ error: err.message })
        return
      }
      res.status(502).json({
        error: `Could not reach ${PROVIDER_COURIER_NAME[provider]} API: ${err instanceof Error ? err.message : 'Network error'}`,
      })
      return
    }

    const saved = await prisma.courierIntegration.upsert({
      where: { userId_provider: { userId, provider } },
      update: {
        credentials: credentialsToStore as unknown as Prisma.InputJsonValue,
        isConnected: true,
        webhookToken,
      },
      create: {
        userId,
        provider,
        credentials: credentialsToStore as unknown as Prisma.InputJsonValue,
        isConnected: true,
        webhookToken,
      },
    })

    res.json({
      provider,
      isConnected: saved.isConnected,
      maskedCredentials: maskProviderCredentials(provider, saved.credentials),
      webhookUrl: buildWebhookUrl(req, webhookPathForProvider(provider), saved.webhookToken),
      updatedAt: saved.updatedAt.toISOString(),
    })
  }),
)

// POST /api/integrations/couriers/:provider/sync — Sync pending orders for Pathao / RedX / Paperfly
router.post(
  '/couriers/:provider/sync',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const provider = parseCourierProvider(String(req.params.provider || ''))
    if (!provider) {
      res.status(400).json({ error: 'Unsupported courier provider. Use pathao, redx, or paperfly.' })
      return
    }

    const userId = req.userId!
    const integration = await prisma.courierIntegration.findUnique({
      where: { userId_provider: { userId, provider } },
    })

    if (!integration?.isConnected) {
      res.status(400).json({
        error: `${PROVIDER_COURIER_NAME[provider]} is not connected. Add your credentials first.`,
      })
      return
    }

    const courierName = PROVIDER_COURIER_NAME[provider]
    const pendingOrders = await prisma.order.findMany({
      where: {
        userId,
        status: 'PENDING',
        courier: { equals: courierName, mode: 'insensitive' },
        OR: [{ consignmentId: { not: null } }, { trackingCode: { not: null } }],
      },
      orderBy: { orderDate: 'desc' },
    })

    let pathaoCreds =
      provider === 'PATHAO' ? ({ ...(integration.credentials as unknown as PathaoCredentials) } as PathaoCredentials) : null

    if (provider === 'PATHAO' && pathaoCreds && (!pathaoCreds.accessToken || (pathaoCreds.expiresAt && pathaoCreds.expiresAt < Date.now() + 60_000))) {
      try {
        const refreshed = await issuePathaoToken(pathaoCreds)
        pathaoCreds = { ...pathaoCreds, ...refreshed }
        await prisma.courierIntegration.update({
          where: { id: integration.id },
          data: { credentials: pathaoCreds as unknown as Prisma.InputJsonValue },
        })
      } catch {
        // Proceed with existing token or let individual order requests fail gracefully
      }
    }

    let updated = 0
    let deliveredUpdated = 0
    let returnedUpdated = 0
    const BATCH_SIZE = 5

    for (let i = 0; i < pendingOrders.length; i += BATCH_SIZE) {
      const batch = pendingOrders.slice(i, i + BATCH_SIZE)
      await Promise.all(
        batch.map(async (order) => {
          try {
            let nextStatus: 'PENDING' | 'DELIVERED' | 'RETURNED' | null = null

            if (provider === 'PATHAO' && pathaoCreds) {
              const cid = order.consignmentId || order.trackingCode
              if (!cid || !pathaoCreds.accessToken) return
              let result = await fetchPathaoOrderStatus(pathaoCreds.accessToken, cid)
              if (result.status === 401) {
                const refreshed = await issuePathaoToken(pathaoCreds)
                pathaoCreds = { ...pathaoCreds, ...refreshed }
                await prisma.courierIntegration.update({
                  where: { id: integration.id },
                  data: { credentials: pathaoCreds as unknown as Prisma.InputJsonValue },
                })
                result = await fetchPathaoOrderStatus(refreshed.accessToken, cid)
              }
              nextStatus = result.nextStatus
            } else if (provider === 'REDX') {
              const creds = integration.credentials as unknown as RedxCredentials
              const tracking = order.trackingCode || order.consignmentId
              if (!tracking || !creds.accessToken) return
              nextStatus = await fetchRedxParcelStatus(creds.accessToken, tracking)
            } else if (provider === 'PAPERFLY') {
              const creds = integration.credentials as unknown as PaperflyCredentials
              const ref = order.trackingCode || order.consignmentId || order.orderNumber
              if (!ref || !creds.apiKey || !creds.username) return
              nextStatus = await fetchPaperflyOrderStatus(creds, ref)
            }

            if (nextStatus && nextStatus !== order.status) {
              await prisma.order.update({
                where: { id: order.id },
                data: { status: nextStatus },
              })
              updated++
              if (nextStatus === 'DELIVERED') deliveredUpdated++
              else if (nextStatus === 'RETURNED') returnedUpdated++
            }
          } catch {
            // Skip transient errors for individual orders
          }
        }),
      )
    }

    await recordCourierSyncLog({
      userId,
      source: 'API_SYNC',
      courier: courierName,
      rowCount: pendingOrders.length,
      updatedCount: updated,
      status: 'SUCCESS',
    })

    res.json({
      provider,
      checked: pendingOrders.length,
      updated,
      deliveredUpdated,
      returnedUpdated,
    })
  }),
)

export default router
