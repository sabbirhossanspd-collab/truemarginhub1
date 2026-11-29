import { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends Request {
  userId?: string
}

interface JwtPayload {
  userId: string
}

export function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'truemarginhub-v1-dev-secret-change-in-production'
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: missing Bearer token' })
    return
  }

  const token = header.slice('Bearer '.length).trim()
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload
    if (!decoded.userId) {
      res.status(401).json({ error: 'Unauthorized: invalid token payload' })
      return
    }
    req.userId = decoded.userId
    next()
  } catch {
    res.status(401).json({ error: 'Unauthorized: invalid or expired token' })
  }
}
