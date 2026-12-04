import { prisma } from '../lib/prisma.js'

export async function recordCourierSyncLog(input: {
  userId: string
  source: 'CSV_UPLOAD' | 'API_SYNC'
  courier: string
  rowCount: number
  updatedCount: number
  status: 'SUCCESS' | 'FAILED'
  errorMessage?: string | null
}): Promise<void> {
  try {
    await prisma.courierSyncLog.create({
      data: {
        userId: input.userId,
        source: input.source,
        courier: input.courier,
        rowCount: input.rowCount,
        updatedCount: input.updatedCount,
        status: input.status,
        errorMessage: input.errorMessage ? input.errorMessage.slice(0, 500) : null,
      },
    })
  } catch {
    // Non-blocking audit logger — never fail main order/sync transaction
  }
}
