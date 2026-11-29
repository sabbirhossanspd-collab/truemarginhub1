import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { authMiddleware, AuthRequest } from '../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

const productCreateSchema = z.object({
  name: z.string().min(1, 'Product name is required').transform((s) => s.trim()),
  sku: z.string().min(1, 'SKU is required').transform((s) => s.trim().toUpperCase()),
  sellingPrice: z.coerce.number().nonnegative(),
  cogs: z.coerce.number().nonnegative(),
  packagingCost: z.coerce.number().nonnegative().default(0),
})

const productUpdateSchema = productCreateSchema.partial()

// GET /api/products
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  const products = await prisma.product.findMany({
    where: { userId: req.userId! },
    orderBy: { createdAt: 'desc' },
  })
  res.json({ products })
}))

// POST /api/products
router.post('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  const parsed = productCreateSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
    return
  }

  const { name, sku, sellingPrice, cogs, packagingCost } = parsed.data
  const userId = req.userId!

  const existing = await prisma.product.findUnique({
    where: { userId_sku: { userId, sku } },
  })
  if (existing) {
    res.status(409).json({ error: `SKU "${sku}" already exists for your business` })
    return
  }

  const product = await prisma.product.create({
    data: { userId, name, sku, sellingPrice, cogs, packagingCost },
  })
  res.status(201).json({ product })
}))

// PUT /api/products/:id
router.put('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const parsed = productUpdateSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
    return
  }

  const userId = req.userId!
  const id = String(req.params.id)

  const existing = await prisma.product.findFirst({ where: { id, userId } })
  if (!existing) {
    res.status(404).json({ error: 'Product not found' })
    return
  }

  if (parsed.data.sku && parsed.data.sku !== existing.sku) {
    const skuConflict = await prisma.product.findUnique({
      where: { userId_sku: { userId, sku: parsed.data.sku } },
    })
    if (skuConflict) {
      res.status(409).json({ error: `SKU "${parsed.data.sku}" already exists` })
      return
    }
  }

  const product = await prisma.product.update({
    where: { id },
    data: parsed.data,
  })
  res.json({ product })
}))

// DELETE /api/products/:id
router.delete('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.userId!
  const id = String(req.params.id)

  const existing = await prisma.product.findFirst({ where: { id, userId } })
  if (!existing) {
    res.status(404).json({ error: 'Product not found' })
    return
  }

  await prisma.product.delete({ where: { id } })
  res.json({ deleted: true, id })
}))

export default router
