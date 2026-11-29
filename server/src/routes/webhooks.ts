import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import {
  CourierProvider,
  NormalizedSyncStatus,
  PathaoCredentials,
  mapPaperflyDeliveryStatus,
  mapPathaoDeliveryStatus,
  mapRedxDeliveryStatus,
  mapSteadfastDeliveryStatus,
} from '../utils/courierProviders.js'

const router = Router()

function cleanStr(val: unknown): string | null {
  if (val === undefined || val === null) return null
  const s = String(val).trim()
  return s || null
}

function finiteNonNegative(val: unknown): number | null {
  if (val === undefined || val === null || val === '') return null
  const n = Number(val)
  return Number.isFinite(n) && n >= 0 ? n : null
}

async function applyWebhookOrderUpdate(opts: {
  userId: string
  consignmentId: string | null
  trackingCode: string | null
  invoice: string | null
  nextStatus: NormalizedSyncStatus | null
  courierFee: number | null
  codAmount: number | null
}) {
  const { userId, consignmentId, trackingCode, invoice, nextStatus, courierFee, codAmount } = opts

  const orFilters = [
    ...(consignmentId ? [{ consignmentId }, { trackingCode: consignmentId }] : []),
    ...(trackingCode ? [{ trackingCode }, { consignmentId: trackingCode }] : []),
    ...(invoice ? [{ orderNumber: invoice }] : []),
  ]

  if (orFilters.length === 0) {
    return { found: false as const, missingIdentifiers: true as const }
  }

  const order = await prisma.order.findFirst({
    where: {
      userId,
      OR: orFilters,
    },
  })

  if (!order) {
    return { found: false as const, missingIdentifiers: false as const }
  }

  const updatedOrder = await prisma.order.update({
    where: { id: order.id },
    data: {
      status: nextStatus ?? order.status,
      ...(consignmentId ? { consignmentId } : {}),
      ...(trackingCode ? { trackingCode } : {}),
      ...(courierFee !== null ? { courierFee } : {}),
      ...(codAmount !== null ? { codAmount } : {}),
    },
  })

  return { found: true as const, order: updatedOrder }
}

async function findIntegrationByToken(provider: CourierProvider, rawToken: string) {
  const token = rawToken.trim()
  if (!token) return null
  const integration = await prisma.courierIntegration.findUnique({
    where: { webhookToken: token },
    select: { id: true, userId: true, provider: true, credentials: true },
  })
  if (!integration || integration.provider !== provider) return null
  return integration
}

// POST /api/webhooks/steadfast/:token
router.post(
  '/steadfast/:token',
  asyncHandler(async (req: Request, res: Response) => {
    const token = String(req.params.token || '').trim()
    if (!token) {
      res.status(401).json({ error: 'Missing webhook token' })
      return
    }

    const user = await prisma.user.findUnique({
      where: { steadfastWebhookToken: token },
      select: { id: true },
    })

    if (!user) {
      res.status(401).json({ error: 'Invalid webhook token' })
      return
    }

    const payload = (req.body || {}) as Record<string, unknown>
    const notificationType =
      typeof payload.notification_type === 'string' ? payload.notification_type.toLowerCase() : 'delivery_status'

    if (notificationType !== 'delivery_status' && typeof payload.status !== 'string') {
      res.json({ received: true, updated: false, notificationType })
      return
    }

    const consignmentId = cleanStr(payload.consignment_id)
    const invoice = cleanStr(payload.invoice)
    const nextStatus = typeof payload.status === 'string' ? mapSteadfastDeliveryStatus(payload.status) : null

    const result = await applyWebhookOrderUpdate({
      userId: user.id,
      consignmentId,
      trackingCode: null,
      invoice,
      nextStatus,
      courierFee: finiteNonNegative(payload.delivery_charge),
      codAmount: finiteNonNegative(payload.cod_amount),
    })

    if (!result.found && result.missingIdentifiers) {
      res.status(400).json({ error: 'Webhook payload missing consignment_id and invoice' })
      return
    }

    if (!result.found) {
      res.json({ received: true, updated: false, message: 'No matching order found' })
      return
    }

    res.json({
      received: true,
      updated: true,
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      status: result.order.status,
    })
  }),
)

// POST /api/webhooks/pathao/:token
router.post(
  '/pathao/:token',
  asyncHandler(async (req: Request, res: Response) => {
    const integration = await findIntegrationByToken('PATHAO', String(req.params.token || ''))
    if (!integration) {
      res.status(401).json({ error: 'Invalid Pathao webhook token' })
      return
    }

    const creds = (integration.credentials || {}) as Partial<PathaoCredentials>
    if (creds.webhookSecret) {
      res.setHeader('X-Pathao-Merchant-Webhook-Integration-Secret', creds.webhookSecret)
    }

    const payload = (req.body || {}) as Record<string, unknown>
    const event = cleanStr(payload.event)?.toLowerCase()

    if (event === 'webhook_integration') {
      res.status(202).json({ received: true, updated: false, event })
      return
    }

    const consignmentId = cleanStr(payload.consignment_id)
    const invoice = cleanStr(payload.merchant_order_id) || cleanStr(payload.invoice)
    const rawStatus = cleanStr(payload.order_status) || cleanStr(payload.event) || cleanStr(payload.status)

    const result = await applyWebhookOrderUpdate({
      userId: integration.userId,
      consignmentId,
      trackingCode: consignmentId,
      invoice,
      nextStatus: rawStatus ? mapPathaoDeliveryStatus(rawStatus) : null,
      courierFee: finiteNonNegative(payload.delivery_fee ?? payload.fee),
      codAmount: finiteNonNegative(payload.collected_amount ?? payload.cod_amount),
    })

    if (!result.found) {
      res.status(202).json({
        received: true,
        updated: false,
        message: result.missingIdentifiers ? 'Payload acknowledged' : 'No matching order found',
      })
      return
    }

    res.status(202).json({
      received: true,
      updated: true,
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      status: result.order.status,
    })
  }),
)

// POST /api/webhooks/redx/:token
router.post(
  '/redx/:token',
  asyncHandler(async (req: Request, res: Response) => {
    const integration = await findIntegrationByToken('REDX', String(req.params.token || ''))
    if (!integration) {
      res.status(401).json({ error: 'Invalid RedX webhook token' })
      return
    }

    const payload = (req.body || {}) as Record<string, unknown>
    const trackingCode = cleanStr(payload.tracking_number) || cleanStr(payload.tracking_id)
    const invoice = cleanStr(payload.invoice_number) || cleanStr(payload.merchant_invoice_id)
    const rawStatus = cleanStr(payload.status)

    const result = await applyWebhookOrderUpdate({
      userId: integration.userId,
      consignmentId: null,
      trackingCode,
      invoice,
      nextStatus: rawStatus ? mapRedxDeliveryStatus(rawStatus) : null,
      courierFee: finiteNonNegative(payload.delivery_charge ?? payload.charge),
      codAmount: finiteNonNegative(payload.cash_collection_amount ?? payload.cod_amount),
    })

    if (!result.found && result.missingIdentifiers) {
      res.status(400).json({ error: 'Webhook payload missing tracking_number and invoice_number' })
      return
    }

    if (!result.found) {
      res.json({ received: true, updated: false, message: 'No matching order found' })
      return
    }

    res.json({
      received: true,
      updated: true,
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      status: result.order.status,
    })
  }),
)

// POST /api/webhooks/paperfly/:token
router.post(
  '/paperfly/:token',
  asyncHandler(async (req: Request, res: Response) => {
    const integration = await findIntegrationByToken('PAPERFLY', String(req.params.token || ''))
    if (!integration) {
      res.status(401).json({ error: 'Invalid Paperfly webhook token' })
      return
    }

    const payload = (req.body || {}) as Record<string, unknown>
    const trackingCode =
      cleanStr(payload.tracking_number) ||
      cleanStr(payload.reference_number) ||
      cleanStr(payload.ReferenceNumber) ||
      cleanStr(payload.barcode)
    const consignmentId = cleanStr(payload.consignment_id)
    const invoice = cleanStr(payload.order_id) || cleanStr(payload.merchant_order_id) || cleanStr(payload.invoice)
    const rawStatus = cleanStr(payload.status) || cleanStr(payload.delivery_status) || cleanStr(payload.order_status)

    const result = await applyWebhookOrderUpdate({
      userId: integration.userId,
      consignmentId,
      trackingCode,
      invoice,
      nextStatus: rawStatus ? mapPaperflyDeliveryStatus(rawStatus) : null,
      courierFee: finiteNonNegative(payload.delivery_charge ?? payload.courier_fee),
      codAmount: finiteNonNegative(payload.cod_amount ?? payload.collected_amount),
    })

    if (!result.found && result.missingIdentifiers) {
      res.status(400).json({ error: 'Webhook payload missing order tracking identifier' })
      return
    }

    if (!result.found) {
      res.json({ received: true, updated: false, message: 'No matching order found' })
      return
    }

    res.json({
      received: true,
      updated: true,
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      status: result.order.status,
    })
  }),
)

export default router
