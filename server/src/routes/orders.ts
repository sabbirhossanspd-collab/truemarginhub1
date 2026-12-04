import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { authMiddleware, AuthRequest } from '../middleware/auth.js'
import { recordCourierSyncLog } from '../utils/syncLogger.js'
import {
  mapCourierRow,
  normalizeCourierName,
  normalizeOrderStatus,
  parseCsvText,
} from '../utils/csvCourierParser.js'

const router = Router()
router.use(authMiddleware)

const createOrderSchema = z.object({
  orderId: z.string().optional(),
  orderNumber: z.string().optional(),
  productId: z.string().optional(),
  sku: z.string().optional(),
  productName: z.string().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  city: z.string().optional(),
  quantity: z.coerce.number().int().min(1).default(1),
  codAmount: z.coerce.number().nonnegative(),
  courierFee: z.coerce.number().nonnegative().default(0),
  codFee: z.coerce.number().nonnegative().default(0),
  returnFee: z.coerce.number().nonnegative().default(0),
  status: z.string().optional(),
  courierName: z.string().optional(),
  courier: z.string().optional(),
  consignmentId: z.string().optional(),
  trackingCode: z.string().optional(),
  orderDate: z.string().optional(),
})

const updateOrderSchema = z.object({
  status: z.string().optional(),
  productId: z.string().nullable().optional(),
  sku: z.string().optional(),
  productName: z.string().optional(),
  quantity: z.coerce.number().int().min(1).optional(),
  codAmount: z.coerce.number().nonnegative().optional(),
  courierFee: z.coerce.number().nonnegative().optional(),
  codFee: z.coerce.number().nonnegative().optional(),
  returnFee: z.coerce.number().nonnegative().optional(),
  courierName: z.string().optional(),
  courier: z.string().optional(),
  consignmentId: z.string().nullable().optional(),
  trackingCode: z.string().nullable().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  orderDate: z.string().optional(),
})

const importCsvSchema = z.object({
  courier: z.string().optional(),
  csv: z.string().optional(),
  rows: z.array(z.record(z.unknown())).optional(),
})

// GET /api/orders
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.userId!
  const status = typeof req.query.status === 'string' ? normalizeOrderStatus(req.query.status) : undefined
  const courier = typeof req.query.courier === 'string' ? req.query.courier : undefined

  const orders = await prisma.order.findMany({
    where: {
      userId,
      ...(req.query.status ? { status } : {}),
      ...(courier ? { courier } : {}),
    },
    include: {
      product: {
        select: { id: true, name: true, sku: true, cogs: true, packagingCost: true, sellingPrice: true },
      },
    },
    orderBy: { orderDate: 'desc' },
  })
  res.json({ orders })
}))

// POST /api/orders
router.post('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  const parsed = createOrderSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
    return
  }

  const userId = req.userId!
  const d = parsed.data
  const orderNumber = (d.orderNumber || d.orderId || `TM-${Date.now().toString().slice(-6)}`).trim()

  const duplicate = await prisma.order.findUnique({
    where: { userId_orderNumber: { userId, orderNumber } },
  })
  if (duplicate) {
    res.status(409).json({ error: `Order "${orderNumber}" already exists` })
    return
  }

  // Match product by productId or SKU to compute COGS snapshot
  const normalizedSku = d.sku?.trim().toUpperCase()
  const product = d.productId
    ? await prisma.product.findFirst({ where: { id: d.productId, userId } })
    : normalizedSku
      ? await prisma.product.findUnique({ where: { userId_sku: { userId, sku: normalizedSku } } })
      : null

  const sku = product?.sku || normalizedSku || 'UNMATCHED-SKU'
  const productName = d.productName?.trim() || product?.name || sku
  const cogsSnapshot = product ? (product.cogs + product.packagingCost) * d.quantity : 0

  const order = await prisma.order.create({
    data: {
      userId,
      productId: product?.id ?? null,
      orderNumber,
      customerName: d.customerName?.trim() || 'F-commerce Customer',
      customerPhone: d.customerPhone?.trim() || null,
      city: d.city?.trim() || null,
      sku,
      productName,
      quantity: d.quantity,
      courier: normalizeCourierName(d.courierName || d.courier),
      consignmentId: d.consignmentId?.trim() || null,
      trackingCode: d.trackingCode?.trim() || null,
      status: normalizeOrderStatus(d.status),
      codAmount: d.codAmount,
      courierFee: d.courierFee,
      codFee: d.codFee,
      returnFee: d.returnFee,
      cogsSnapshot,
      orderDate: d.orderDate ? new Date(d.orderDate) : new Date(),
    },
  })

  res.status(201).json({ order })
}))

// PATCH /api/orders/:id
router.patch('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const parsed = updateOrderSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
    return
  }

  const userId = req.userId!
  const id = String(req.params.id)
  const existing = await prisma.order.findFirst({ where: { id, userId } })
  if (!existing) {
    res.status(404).json({ error: 'Order not found' })
    return
  }

  const d = parsed.data
  const nextQuantity = d.quantity ?? existing.quantity

  let nextProductId = d.productId !== undefined ? d.productId : existing.productId
  let nextSku = d.sku ? d.sku.trim().toUpperCase() : existing.sku
  let nextCogsSnapshot = existing.cogsSnapshot

  if (d.productId !== undefined || d.sku !== undefined || d.quantity !== undefined) {
    const linkedProduct = nextProductId
      ? await prisma.product.findFirst({ where: { id: nextProductId, userId } })
      : await prisma.product.findUnique({ where: { userId_sku: { userId, sku: nextSku } } })

    if (linkedProduct) {
      nextProductId = linkedProduct.id
      nextSku = linkedProduct.sku
      nextCogsSnapshot = (linkedProduct.cogs + linkedProduct.packagingCost) * nextQuantity
    }
  }

  const order = await prisma.order.update({
    where: { id },
    data: {
      ...(d.status !== undefined ? { status: normalizeOrderStatus(d.status) } : {}),
      ...(d.courierName !== undefined || d.courier !== undefined
        ? { courier: normalizeCourierName(d.courierName || d.courier) }
        : {}),
      ...(d.consignmentId !== undefined ? { consignmentId: d.consignmentId } : {}),
      ...(d.trackingCode !== undefined ? { trackingCode: d.trackingCode } : {}),
      ...(d.customerName !== undefined ? { customerName: d.customerName } : {}),
      ...(d.customerPhone !== undefined ? { customerPhone: d.customerPhone } : {}),
      ...(d.city !== undefined ? { city: d.city } : {}),
      ...(d.productName !== undefined ? { productName: d.productName } : {}),
      ...(d.codAmount !== undefined ? { codAmount: d.codAmount } : {}),
      ...(d.courierFee !== undefined ? { courierFee: d.courierFee } : {}),
      ...(d.codFee !== undefined ? { codFee: d.codFee } : {}),
      ...(d.returnFee !== undefined ? { returnFee: d.returnFee } : {}),
      ...(d.orderDate !== undefined ? { orderDate: new Date(d.orderDate) } : {}),
      productId: nextProductId,
      sku: nextSku,
      quantity: nextQuantity,
      cogsSnapshot: nextCogsSnapshot,
    },
  })

  res.json({ order })
}))

// POST /api/orders/import-csv
router.post('/import-csv', asyncHandler(async (req: AuthRequest, res: Response) => {
  const parsed = importCsvSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
    return
  }

  const { courier, csv, rows } = parsed.data
  const rawRows: Record<string, unknown>[] = rows && rows.length > 0 ? rows : csv ? parseCsvText(csv) : []

  if (rawRows.length === 0) {
    res.status(400).json({ error: 'Provide either non-empty "rows" array or "csv" string' })
    return
  }

  const userId = req.userId!

  // Preload user's products & existing orderNumbers to keep bulk import fast & duplicate-safe
  const [userProducts, existingOrders] = await Promise.all([
    prisma.product.findMany({ where: { userId } }),
    prisma.order.findMany({ where: { userId }, select: { orderNumber: true } }),
  ])

  const productBySku = new Map(userProducts.map((p) => [p.sku.toUpperCase(), p]))
  const existingSet = new Set(existingOrders.map((o) => o.orderNumber))

  const mapped = rawRows.map((r) => mapCourierRow(r, courier)).filter((x): x is NonNullable<typeof x> => x !== null)
  const skipped = rawRows.length - mapped.length

  if (mapped.length === 0) {
    await recordCourierSyncLog({
      userId,
      source: 'CSV_UPLOAD',
      courier: courier || 'Auto',
      rowCount: rawRows.length,
      updatedCount: 0,
      status: 'FAILED',
      errorMessage: 'No valid orders found in CSV/rows payload',
    })
    res.status(400).json({ error: 'No valid orders found in CSV/rows payload' })
    return
  }

  // Deduplicate within the same upload batch (last row wins)
  const dedupedByOrderNo = new Map<string, (typeof mapped)[number]>()
  for (const item of mapped) {
    dedupedByOrderNo.set(item.orderNumber, item)
  }

  let createdCount = 0
  let updatedCount = 0

  const upserts = Array.from(dedupedByOrderNo.values()).map((item) => {
    const product = productBySku.get(item.sku.toUpperCase())
    const cogsSnapshot = product ? (product.cogs + product.packagingCost) * item.quantity : 0
    const productName = product?.name || item.productName

    if (existingSet.has(item.orderNumber)) updatedCount++
    else createdCount++

    return prisma.order.upsert({
      where: { userId_orderNumber: { userId, orderNumber: item.orderNumber } },
      create: {
        userId,
        productId: product?.id ?? null,
        orderNumber: item.orderNumber,
        customerName: item.customerName,
        customerPhone: item.customerPhone,
        city: item.city,
        sku: product?.sku || item.sku,
        productName,
        quantity: item.quantity,
        courier: item.courier,
        consignmentId: item.consignmentId,
        trackingCode: item.trackingCode,
        status: item.status,
        codAmount: item.codAmount,
        courierFee: item.courierFee,
        codFee: item.codFee,
        returnFee: item.returnFee,
        cogsSnapshot,
        orderDate: item.orderDate,
      },
      update: {
        status: item.status,
        courier: item.courier,
        ...(item.consignmentId ? { consignmentId: item.consignmentId } : {}),
        trackingCode: item.trackingCode,
        codAmount: item.codAmount,
        courierFee: item.courierFee,
        codFee: item.codFee,
        returnFee: item.returnFee,
        ...(product ? { productId: product.id, sku: product.sku, productName, cogsSnapshot } : {}),
      },
    })
  })

  const orders = await prisma.$transaction(upserts)

  await recordCourierSyncLog({
    userId,
    source: 'CSV_UPLOAD',
    courier: courier || orders[0]?.courier || 'Auto',
    rowCount: upserts.length,
    updatedCount: updatedCount,
    status: 'SUCCESS',
  })

  res.json({
    imported: createdCount,
    updated: updatedCount,
    skipped,
    totalProcessed: upserts.length,
    orders,
  })
}))

export default router
