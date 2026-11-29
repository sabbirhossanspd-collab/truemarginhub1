import { Router, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { authMiddleware, AuthRequest } from '../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

type RangeParam = 'today' | '7d' | '30d'

function getDateWindow(rangeRaw?: string): { range: RangeParam; startDate: Date; endDate: Date; daysCount: number } {
  const normalized = (rangeRaw || '30d').trim().toLowerCase()
  const range: RangeParam = normalized === 'today' ? 'today' : normalized === '7d' ? '7d' : '30d'

  const endDate = new Date()
  endDate.setHours(23, 59, 59, 999)

  const startDate = new Date()
  startDate.setHours(0, 0, 0, 0)

  let daysCount = 30
  if (range === 'today') {
    daysCount = 1
  } else if (range === '7d') {
    startDate.setDate(startDate.getDate() - 6)
    daysCount = 7
  } else {
    startDate.setDate(startDate.getDate() - 29)
    daysCount = 30
  }

  return { range, startDate, endDate, daysCount }
}

// GET /api/finance/true-margin?range=today|7d|30d
router.get('/true-margin', asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.userId!
  const { range, startDate, endDate, daysCount } = getDateWindow(
    typeof req.query.range === 'string' ? req.query.range : undefined,
  )

  const [orders, expenses, products] = await Promise.all([
    prisma.order.findMany({
      where: {
        userId,
        orderDate: { gte: startDate, lte: endDate },
      },
      include: {
        product: {
          select: { id: true, name: true, sku: true, cogs: true, packagingCost: true },
        },
      },
      orderBy: { orderDate: 'asc' },
    }),
    prisma.expense.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: endDate },
      },
    }),
    prisma.product.findMany({
      where: { userId },
      select: { id: true, name: true, sku: true, cogs: true, packagingCost: true },
    }),
  ])

  const productBySku = new Map(products.map((p) => [p.sku.toUpperCase(), p]))

  let grossRevenue = 0
  let cogsAndPackaging = 0
  let courierAndCodFees = 0
  let returnLoss = 0

  let deliveredOrders = 0
  let returnedOrders = 0
  let pendingOrders = 0
  let cancelledOrders = 0

  type SkuBucket = {
    sku: string
    productName: string
    deliveredCount: number
    returnedCount: number
    pendingCount: number
    revenue: number
    cogs: number
    courierAndReturnCost: number
  }
  const skuMap = new Map<string, SkuBucket>()

  // Daily buckets for chart
  const dailyMap = new Map<string, { label: string; revenue: number; profit: number }>()
  for (let i = 0; i < daysCount; i++) {
    const d = new Date(startDate)
    d.setDate(startDate.getDate() + i)
    const key = d.toISOString().slice(0, 10)
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    dailyMap.set(key, { label, revenue: 0, profit: 0 })
  }

  for (const order of orders) {
    const skuKey = order.sku.toUpperCase()
    const linkedProduct = order.product || productBySku.get(skuKey)

    const unitCogs = linkedProduct ? linkedProduct.cogs : 0
    const unitPackaging = linkedProduct ? linkedProduct.packagingCost : 0
    const orderCogsAndPkg =
      order.cogsSnapshot > 0 ? order.cogsSnapshot : (unitCogs + unitPackaging) * order.quantity
    const orderPackagingLoss = unitPackaging * order.quantity

    const existingBucket = skuMap.get(skuKey) || {
      sku: skuKey,
      productName: linkedProduct?.name || order.productName,
      deliveredCount: 0,
      returnedCount: 0,
      pendingCount: 0,
      revenue: 0,
      cogs: 0,
      courierAndReturnCost: 0,
    }

    const dayKey = new Date(order.orderDate).toISOString().slice(0, 10)
    const dayBucket = dailyMap.get(dayKey)

    if (order.status === 'DELIVERED') {
      deliveredOrders++
      const fees = order.courierFee + order.codFee

      grossRevenue += order.codAmount
      cogsAndPackaging += orderCogsAndPkg
      courierAndCodFees += fees

      existingBucket.deliveredCount++
      existingBucket.revenue += order.codAmount
      existingBucket.cogs += orderCogsAndPkg
      existingBucket.courierAndReturnCost += fees

      if (dayBucket) {
        dayBucket.revenue += order.codAmount
        dayBucket.profit += order.codAmount - orderCogsAndPkg - fees
      }
    } else if (order.status === 'RETURNED') {
      returnedOrders++
      const retCost = order.courierFee + order.returnFee + orderPackagingLoss
      returnLoss += retCost

      existingBucket.returnedCount++
      existingBucket.courierAndReturnCost += retCost

      if (dayBucket) {
        dayBucket.profit -= retCost
      }
    } else if (order.status === 'CANCELLED') {
      cancelledOrders++
    } else {
      pendingOrders++
      existingBucket.pendingCount++
    }

    skuMap.set(skuKey, existingBucket)
  }

  let adSpend = 0
  let fixedAndOtherExpenses = 0

  for (const exp of expenses) {
    if (exp.category === 'AD_SPEND') {
      adSpend += exp.amount
    } else {
      fixedAndOtherExpenses += exp.amount
    }
    const dayKey = new Date(exp.date).toISOString().slice(0, 10)
    const dayBucket = dailyMap.get(dayKey)
    if (dayBucket) {
      dayBucket.profit -= exp.amount
    }
  }

  const trueNetProfit =
    grossRevenue - cogsAndPackaging - courierAndCodFees - returnLoss - adSpend - fixedAndOtherExpenses
  const trueNetMarginPct = grossRevenue > 0 ? Math.round((trueNetProfit / grossRevenue) * 1000) / 10 : 0

  const closedOrders = deliveredOrders + returnedOrders
  const returnRatePct = closedOrders > 0 ? Math.round((returnedOrders / closedOrders) * 1000) / 10 : 0

  const skuBreakdown = Array.from(skuMap.values())
    .map((b) => {
      const closed = b.deliveredCount + b.returnedCount
      const skuReturnRate = closed > 0 ? Math.round((b.returnedCount / closed) * 1000) / 10 : 0
      const netContribution = b.revenue - b.cogs - b.courierAndReturnCost
      const marginPct = b.revenue > 0 ? Math.round((netContribution / b.revenue) * 1000) / 10 : 0
      return {
        ...b,
        returnRatePct: skuReturnRate,
        netContribution,
        marginPct,
      }
    })
    .sort((a, b) => b.revenue - a.revenue || b.netContribution - a.netContribution)

  res.json({
    range,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    counts: {
      totalOrders: orders.length,
      deliveredOrders,
      returnedOrders,
      pendingOrders,
      cancelledOrders,
      returnRatePct,
    },
    waterfall: {
      grossRevenue,
      cogsAndPackaging,
      courierAndCodFees,
      returnLoss,
      adSpend,
      fixedAndOtherExpenses,
      trueNetProfit,
      trueNetMarginPct,
    },
    skuBreakdown,
    dailySeries: Array.from(dailyMap.values()),
  })
}))

export default router
