import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { authMiddleware, AuthRequest } from '../middleware/auth.js'

const router = Router()
router.use(authMiddleware)

const createExpenseSchema = z.object({
  date: z.string().optional(),
  category: z
    .enum(['AD_SPEND', 'FIXED', 'OPERATIONAL', 'OTHER'])
    .transform((c) => (c === 'OPERATIONAL' ? 'FIXED' : c)),
  amount: z.coerce.number().nonnegative(),
  title: z.string().optional(),
  note: z.string().optional(),
  notes: z.string().optional(),
})

// GET /api/expenses
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.userId!
  const category = typeof req.query.category === 'string' ? req.query.category : undefined

  const expenses = await prisma.expense.findMany({
    where: {
      userId,
      ...(category ? { category } : {}),
    },
    orderBy: { date: 'desc' },
  })
  res.json({ expenses })
}))

// POST /api/expenses
router.post('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  const parsed = createExpenseSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
    return
  }

  const d = parsed.data
  const notes = (d.note ?? d.notes)?.trim() || null
  const defaultTitle =
    d.category === 'AD_SPEND'
      ? 'Meta Ad Spend'
      : d.category === 'FIXED'
        ? 'Fixed Operational Cost'
        : 'Other Expense'

  const expense = await prisma.expense.create({
    data: {
      userId: req.userId!,
      title: d.title?.trim() || notes || defaultTitle,
      category: d.category,
      amount: d.amount,
      date: d.date ? new Date(d.date) : new Date(),
      notes,
    },
  })

  res.status(201).json({ expense })
}))

// DELETE /api/expenses/:id
router.delete('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.userId!
  const id = String(req.params.id)

  const existing = await prisma.expense.findFirst({ where: { id, userId } })
  if (!existing) {
    res.status(404).json({ error: 'Expense not found' })
    return
  }

  await prisma.expense.delete({ where: { id } })
  res.json({ deleted: true, id })
}))

export default router
