import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { prisma } from './lib/prisma.js'
import authRoutes from './routes/auth.js'
import productRoutes from './routes/products.js'
import orderRoutes from './routes/orders.js'
import expenseRoutes from './routes/expenses.js'
import financeRoutes from './routes/finance.js'
import integrationRoutes from './routes/integrations.js'
import webhookRoutes from './routes/webhooks.js'
import settingsRoutes from './routes/settings.js'
import adminRoutes from './routes/admin.js'

dotenv.config()

export const app = express()

const allowedOrigins = [
  'https://truemarginhub.store',
  'https://www.truemarginhub.store',
  ...(process.env.FRONTEND_URL || 'http://localhost:8443')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
    : []),
]

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        callback(null, true)
        return
      }
      callback(new Error(`CORS blocked for origin: ${origin}`))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '5mb' }))

// Health check with PostgreSQL database verification
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({
      status: 'online',
      database: 'connected (postgresql)',
      app: 'TrueMarginHub V1 Backend API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    })
  } catch (err) {
    const inspectUrl = (raw?: string) => {
      const val = raw || ''
      let parseErr: string | null = null
      let protocol = ''
      let username = ''
      let host = ''
      let port = ''
      let pathname = ''
      let passLen = 0
      let badPercent = false
      let querySummary: string[] = []
      try {
        const u = new URL(val)
        protocol = u.protocol
        username = u.username
        host = u.hostname
        port = u.port
        pathname = u.pathname
        passLen = u.password.length
        badPercent = /%(?![0-9A-Fa-f]{2})/.test(u.password)
        const safeKeys = new Set(['pgbouncer', 'sslmode', 'connect_timeout', 'schema', 'connection_limit', 'pool_timeout'])
        querySummary = [...u.searchParams.entries()].map(([k, v]) =>
          safeKeys.has(k) && !v.includes('://') ? `${k}=${v}` : `${k}:len(${v.length})`,
        )
      } catch (e) {
        parseErr = e instanceof Error ? e.message : 'Invalid URL'
      }
      return { hasVal: Boolean(val), parseErr, protocol, username, host, port, pathname, querySummary, passLen, badPercent }
    }

    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      diag: {
        databaseUrl: inspectUrl(process.env.DATABASE_URL),
        directUrl: inspectUrl(process.env.DIRECT_URL),
      },
      error: err instanceof Error ? err.message : 'Unknown error',
    })
  }
})

// V1 API Routes
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/expenses', expenseRoutes)
app.use('/api/finance', financeRoutes)
app.use('/api/integrations', integrationRoutes)
app.use('/api/webhooks', webhookRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/admin', adminRoutes)

// Global error fallback
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled API error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

export default app
