import { PrismaClient } from '@prisma/client'

function sanitizeDbUrl(key: 'DATABASE_URL' | 'DIRECT_URL'): void {
  const raw = process.env[key]
  if (!raw) return

  // Take first line in case multi-line .env block was pasted into one field
  let v = raw.trim().split(/\r?\n/)[0].trim().replace(/^["']|["']$/g, '')
  if (v.startsWith(`${key}=`)) {
    v = v.slice(key.length + 1).trim().replace(/^["']|["']$/g, '')
  }

  // Strip any concatenated env vars (e.g. ...15DIRECT_URL=... or ...JWT_SECRET=...)
  v = v.split(/(?:DATABASE_URL=|DIRECT_URL=|JWT_SECRET=)/i)[0].trim()

  const schemeMatch = v.match(/^(postgres(?:ql)?:\/\/)([^/?#]+)([\s\S]*)$/i)
  if (schemeMatch) {
    const [, scheme, authority, restRaw = ''] = schemeMatch
    let rest = restRaw.trim()

    // Ensure valid query string if pgbouncer= got cut off mid-value
    if (rest.includes('?')) {
      const [pathOnly, qOnly] = rest.split('?')
      const params = new URLSearchParams(qOnly)
      if (params.has('pgbouncer') && params.get('pgbouncer') !== 'true') {
        params.set('pgbouncer', 'true')
      }
      if (params.has('connect_timeout') && !/^\d+$/.test(params.get('connect_timeout') || '')) {
        params.set('connect_timeout', '15')
      }
      if (params.has('sslmode') && !['require', 'prefer', 'verify-full', 'disable'].includes(params.get('sslmode') || '')) {
        params.set('sslmode', 'require')
      }
      rest = `${pathOnly}?${params.toString()}`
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
