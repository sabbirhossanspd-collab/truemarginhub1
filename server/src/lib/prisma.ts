import { PrismaClient } from '@prisma/client'

function sanitizeDbUrl(key: 'DATABASE_URL' | 'DIRECT_URL'): void {
  const raw = process.env[key]
  if (!raw) return

  let v = raw.trim().replace(/^["']|["']$/g, '')
  if (v.startsWith(`${key}=`)) {
    v = v.slice(key.length + 1).trim().replace(/^["']|["']$/g, '')
  }

  const schemeMatch = v.match(/^(postgres(?:ql)?:\/\/)([^/?#]+)([/?#].*)?$/i)
  if (schemeMatch) {
    const [, scheme, authority, restRaw = ''] = schemeMatch
    let rest = restRaw

    // Repair accidentally concatenated env lines inside the query string
    if (/(DATABASE_URL=|DIRECT_URL=|JWT_SECRET=)/i.test(rest)) {
      const isPooler = authority.includes(':6543') || rest.includes('pgbouncer')
      rest = isPooler
        ? '/postgres?pgbouncer=true&sslmode=require&connect_timeout=15'
        : '/postgres?sslmode=require&connect_timeout=15'
      // Keep original pathname if valid
      const pathOnly = restRaw.split('?')[0]
      if (pathOnly && pathOnly.startsWith('/')) {
        rest = `${pathOnly}${isPooler ? '?pgbouncer=true&sslmode=require&connect_timeout=15' : '?sslmode=require&connect_timeout=15'}`
      }
    }

    const lastAt = authority.lastIndexOf('@')
    if (lastAt !== -1) {
      const userInfo = authority.slice(0, lastAt)
      const hostPart = authority.slice(lastAt + 1)
      const firstColon = userInfo.indexOf(':')
      if (firstColon !== -1) {
        const user = userInfo.slice(0, firstColon)
        const rawPass = userInfo.slice(firstColon + 1)
        const safePass = rawPass.replace(/[^a-zA-Z0-9._~%-]/g, (c) => encodeURIComponent(c))
        v = `${scheme}${user}:${safePass}@${hostPart}${rest}`
      }
    }
  }

  process.env[key] = v
}

sanitizeDbUrl('DATABASE_URL')
sanitizeDbUrl('DIRECT_URL')

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(process.env.DATABASE_URL
      ? { datasources: { db: { url: process.env.DATABASE_URL } } }
      : {}),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
