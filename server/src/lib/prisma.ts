import { PrismaClient } from '@prisma/client'

// Strip accidental surrounding quotes/whitespace if pasted into hosting env vars
for (const key of ['DATABASE_URL', 'DIRECT_URL'] as const) {
  const val = process.env[key]
  if (val) {
    process.env[key] = val.trim().replace(/^["']|["']$/g, '')
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
