import { NextFunction, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { AuthRequest } from './auth.js'

const DEFAULT_ADMIN_EMAIL = 'sabbirhossanspd@gmail.com'

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase()
}

export function isUserAdmin(user: { email: string; role?: string | null }): boolean {
  return user.role === 'admin' || user.email.trim().toLowerCase() === getAdminEmail()
}

export async function adminMiddleware(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.userId) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, email: true, role: true, status: true },
    })

    if (!user) {
      res.status(401).json({ error: 'Unauthorized: user not found' })
      return
    }

    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Account suspended' })
      return
    }

    if (!isUserAdmin(user)) {
      res.status(403).json({ error: 'Forbidden: admin privileges required' })
      return
    }

    next()
  } catch (err) {
    next(err)
  }
}
