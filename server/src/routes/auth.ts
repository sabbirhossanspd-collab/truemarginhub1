import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { OAuth2Client } from 'google-auth-library'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { asyncHandler } from '../lib/asyncHandler.js'
import { authMiddleware, AuthRequest, getJwtSecret } from '../middleware/auth.js'
import { getAdminEmail, isUserAdmin } from '../middleware/admin.js'

const router = Router()

function serializeAuthUser(user: {
  id: string
  email: string
  name: string
  businessName: string
  role: string
  plan: string
  status: string
  createdAt: Date
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    businessName: user.businessName,
    role: user.role,
    plan: user.plan,
    status: user.status,
    isAdmin: isUserAdmin(user),
    createdAt: user.createdAt,
  }
}

const DEFAULT_GOOGLE_CLIENT_ID = '1039761620458-ug558ojnpksuvosfj21m72o6445roumr.apps.googleusercontent.com'
const getGoogleClientId = () => (process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID).trim()
const googleClient = new OAuth2Client()

const registerSchema = z.object({
  email: z.string().email().transform((s) => s.trim().toLowerCase()),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required').transform((s) => s.trim()),
  businessName: z.string().min(1, 'Business name is required').transform((s) => s.trim()),
})

const loginSchema = z.object({
  email: z.string().email().transform((s) => s.trim().toLowerCase()),
  password: z.string().min(1, 'Password is required'),
})

const googleAuthSchema = z.object({
  credential: z.string().min(1, 'Google credential token is required'),
})

function signToken(userId: string): string {
  return jwt.sign({ userId }, getJwtSecret(), { expiresIn: '7d' })
}

// POST /api/auth/register
router.post('/register', asyncHandler(async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
    return
  }

  const { email, password, name, businessName } = parsed.data
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' })
    return
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const isInitialAdmin = email === getAdminEmail()
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name,
      businessName,
      role: isInitialAdmin ? 'admin' : 'user',
      lastLoginAt: new Date(),
    },
    select: {
      id: true,
      email: true,
      name: true,
      businessName: true,
      role: true,
      plan: true,
      status: true,
      createdAt: true,
    },
  })

  const token = signToken(user.id)
  res.status(201).json({ token, user: serializeAuthUser(user) })
}))

// POST /api/auth/login
router.post('/login', asyncHandler(async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors })
    return
  }

  const { email, password } = parsed.data
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password' })
    return
  }

  if (!user.passwordHash) {
    res.status(401).json({ error: 'This account uses Google Sign-In. Please click "Continue with Google".' })
    return
  }

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password' })
    return
  }

  if (user.status === 'suspended') {
    res.status(403).json({ error: 'Your account has been suspended. Please contact support.' })
    return
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    select: {
      id: true,
      email: true,
      name: true,
      businessName: true,
      role: true,
      plan: true,
      status: true,
      createdAt: true,
    },
  })

  const token = signToken(updated.id)
  res.json({
    token,
    user: serializeAuthUser(updated),
  })
}))

// POST /api/auth/google
router.post('/google', asyncHandler(async (req: Request, res: Response) => {
  const parsed = googleAuthSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Google credential token is required' })
    return
  }

  const clientId = getGoogleClientId()
  let payload
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: parsed.data.credential,
      audience: clientId,
    })
    payload = ticket.getPayload()
  } catch {
    res.status(401).json({ error: 'Invalid or expired Google credential' })
    return
  }

  if (!payload?.email || !payload.sub || payload.email_verified === false) {
    res.status(401).json({ error: 'Google account email could not be verified' })
    return
  }

  const email = payload.email.trim().toLowerCase()
  const googleId = payload.sub.trim()
  const displayName = (payload.name || email.split('@')[0] || 'Seller').trim()
  const defaultBusinessName = `${displayName}'s Store`

  let user = await prisma.user.findFirst({
    where: { OR: [{ googleId }, { email }] },
  })

  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        googleId,
        passwordHash: null,
        name: displayName,
        businessName: defaultBusinessName,
        role: email === getAdminEmail() ? 'admin' : 'user',
        lastLoginAt: new Date(),
      },
    })
  } else {
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Your account has been suspended. Please contact support.' })
      return
    }
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(!user.googleId ? { googleId } : {}),
        lastLoginAt: new Date(),
      },
    })
  }

  const token = signToken(user.id)
  res.json({
    token,
    user: serializeAuthUser(user),
  })
}))

// GET /api/auth/me
router.get('/me', authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: {
      id: true,
      email: true,
      name: true,
      businessName: true,
      role: true,
      plan: true,
      status: true,
      createdAt: true,
    },
  })
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  if (user.status === 'suspended') {
    res.status(403).json({ error: 'Your account has been suspended.' })
    return
  }
  res.json({ user: serializeAuthUser(user) })
}))

export default router
