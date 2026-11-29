import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { mapSteadfastDeliveryStatus } from './integrations.js'

const router = Router()

// POST /api/webhooks/steadfast/:token (public, authenticated via unique webhook token)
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

    // Acknowledge non-status notifications cleanly (e.g., tracking_update)
    if (notificationType !== 'delivery_status' && typeof payload.status !== 'string') {
      res.json({ received: true, updated: false, notificationType })
      return
    }

    const consignmentId =
      payload.consignment_id !== undefined && payload.consignment_id !== null
        ? String(payload.consignment_id).trim()
        : null
    const invoice =
      payload.invoice !== undefined && payload.invoice !== null ? String(payload.invoice).trim() : null

    if (!consignmentId && !invoice) {
      res.status(400).json({ error: 'Webhook payload missing consignment_id and invoice' })
      return
    }

    const order = await prisma.order.findFirst({
      where: {
        userId: user.id,
        OR: [
          ...(consignmentId ? [{ consignmentId }] : []),
          ...(invoice ? [{ orderNumber: invoice }] : []),
        ],
      },
    })

    if (!order) {
      res.json({ received: true, updated: false, message: 'No matching order found' })
      return
    }

    const nextStatus =
      typeof payload.status === 'string' ? mapSteadfastDeliveryStatus(payload.status) : order.status

    const rawDeliveryCharge = Number(payload.delivery_charge)
    const rawCodAmount = Number(payload.cod_amount)

    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        ...(consignmentId ? { consignmentId } : {}),
        ...(Number.isFinite(rawDeliveryCharge) && rawDeliveryCharge >= 0
          ? { courierFee: rawDeliveryCharge }
          : {}),
        ...(Number.isFinite(rawCodAmount) && rawCodAmount >= 0 ? { codAmount: rawCodAmount } : {}),
      },
    })

    res.json({
      received: true,
      updated: true,
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      status: updatedOrder.status,
    })
  }),
)

export default router
