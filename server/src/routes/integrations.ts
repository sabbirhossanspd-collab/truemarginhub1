import crypto from 'node:crypto'
import { Request, Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { authMiddleware, AuthRequest } from '../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

const PACKZY_BASE = 'https://portal.packzy.com/api/v1'

const connectSteadfastSchema = z.object({
  apiKey: z.string().min(1, 'API Key is required').transform((s) => s.trim()),
  secretKey: z.string().min(1, 'Secret Key is required').transform((s) => s.trim()),
})

export function mapSteadfastDeliveryStatus(raw?: string): 'PENDING' | 'DELIVERED' | 'RETURNED' {
  const s = (raw || '').trim().toLowerCase()
  if (s === 'delivered' || s === 'partial_delivered') return 'DELIVERED'
  if (s === 'cancelled' || s === 'returned') return 'RETURNED'
  return 'PENDING'
}

function maskKey(val: string | null): string | null {
  if (!val) return null
  if (val.length <= 8) return '••••••••'
  return `${val.slice(0, 4)}••••${val.slice(-4)}`
}

function buildWebhookUrl(req: Request, token: string | null): string | null {
  if (!token) return null
  const protoHeader = req.headers['x-forwarded-proto']
  const hostHeader = req.headers['x-forwarded-host']
  const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) || req.protocol || 'https'
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) || req.get('host')
  if (!host) return `/api/webhooks/steadfast/${token}`
  return `${proto}://${host}/api/webhooks/steadfast/${token}`
}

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
      maskedApiKey: maskKey(user.steadfastApiKey),
      hasSecretKey: Boolean(user.steadfastSecretKey),
      webhookUrl: buildWebhookUrl(req, user.steadfastWebhookToken),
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

    // Live verify credentials via Packzy get_balance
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
      maskedApiKey: maskKey(apiKey),
      webhookUrl: buildWebhookUrl(req, webhookToken),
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

    // Process in batches of 5 to keep serverless latency fast and avoid rate limiting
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
            // Skip transient errors for individual orders so the rest of the sync succeeds
          }
        }),
      )
    }

    res.json({
      checked: pendingOrders.length,
      updated,
      deliveredUpdated,
      returnedUpdated,
    })
  }),
)

export default router
