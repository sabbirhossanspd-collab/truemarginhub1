import type { Request } from 'express'

export type CourierProvider = 'PATHAO' | 'REDX' | 'PAPERFLY'
export type NormalizedSyncStatus = 'PENDING' | 'DELIVERED' | 'RETURNED'

export interface PathaoCredentials {
  clientId: string
  clientSecret: string
  username: string
  password: string
  webhookSecret?: string
  accessToken?: string
  refreshToken?: string
  expiresAt?: number
}

export interface RedxCredentials {
  accessToken: string
}

export interface PaperflyCredentials {
  username: string
  password: string
  apiKey: string
}

export const COURIER_PROVIDERS: readonly CourierProvider[] = ['PATHAO', 'REDX', 'PAPERFLY']

export const PROVIDER_COURIER_NAME: Record<CourierProvider, string> = {
  PATHAO: 'Pathao',
  REDX: 'RedX',
  PAPERFLY: 'Paperfly',
}

export function parseCourierProvider(raw: string): CourierProvider | null {
  const upper = raw.trim().toUpperCase()
  if (upper === 'PATHAO' || upper === 'REDX' || upper === 'PAPERFLY') return upper
  return null
}

export function maskSecret(val: unknown): string | null {
  if (typeof val !== 'string' || !val.trim()) return null
  const trimmed = val.trim()
  if (trimmed.length <= 8) return '••••••••'
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`
}

export function buildWebhookUrl(req: Request, pathSegment: string, token: string | null): string | null {
  if (!token) return null
  const protoHeader = req.headers['x-forwarded-proto']
  const hostHeader = req.headers['x-forwarded-host']
  const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) || req.protocol || 'https'
  const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) || req.get('host')
  const path = `/api/webhooks/${pathSegment}/${token}`
  return host ? `${proto}://${host}${path}` : path
}

export function mapSteadfastDeliveryStatus(raw?: string): NormalizedSyncStatus {
  const s = (raw || '').trim().toLowerCase()
  if (s === 'delivered' || s === 'partial_delivered') return 'DELIVERED'
  if (s === 'cancelled' || s === 'returned') return 'RETURNED'
  return 'PENDING'
}

export function mapPathaoDeliveryStatus(raw?: string): NormalizedSyncStatus {
  const s = (raw || '').trim().toLowerCase().replace(/[\s-]+/g, '_')
  if (s === 'delivered' || s === 'partial_delivery' || s === 'partial_delivered') return 'DELIVERED'
  if (s === 'return' || s === 'returned' || s === 'returned_to_merchant' || s === 'cancelled' || s === 'delivery_failed') {
    return 'RETURNED'
  }
  return 'PENDING'
}

export function mapRedxDeliveryStatus(raw?: string): NormalizedSyncStatus {
  const s = (raw || '').trim().toLowerCase().replace(/[\s_]+/g, '-')
  if (s === 'delivered' || s === 'partial-delivered') return 'DELIVERED'
  if (s === 'returned' || s === 'cancelled' || s === 'agent-returning' || s === 'delivery-failed') return 'RETURNED'
  return 'PENDING'
}

export function mapPaperflyDeliveryStatus(raw?: string): NormalizedSyncStatus {
  const s = (raw || '').trim().toLowerCase()
  if (!s) return 'PENDING'
  if (s.includes('deliver') && !s.includes('fail') && !s.includes('not') && !s.includes('undeliver')) {
    return 'DELIVERED'
  }
  if (s.includes('return') || s.includes('cancel') || s === 'ret' || s.includes('fail')) {
    return 'RETURNED'
  }
  return 'PENDING'
}

export function maskProviderCredentials(
  provider: CourierProvider,
  rawCreds: unknown,
): Record<string, string | boolean | null> {
  const creds = (rawCreds && typeof rawCreds === 'object' ? rawCreds : {}) as Record<string, unknown>

  if (provider === 'PATHAO') {
    return {
      clientId: maskSecret(creds.clientId),
      username: typeof creds.username === 'string' ? creds.username : null,
      hasClientSecret: Boolean(creds.clientSecret),
      hasPassword: Boolean(creds.password),
      hasWebhookSecret: Boolean(creds.webhookSecret),
    }
  }

  if (provider === 'REDX') {
    return {
      accessToken: maskSecret(creds.accessToken),
    }
  }

  return {
    username: typeof creds.username === 'string' ? creds.username : null,
    apiKey: maskSecret(creds.apiKey),
    hasPassword: Boolean(creds.password),
  }
}

const PATHAO_BASE = 'https://api-hermes.pathao.com'
const REDX_BASE = 'https://openapi.redx.com.bd/v1.0.0-beta'
const PAPERFLY_TRACK_URL = 'https://api.paperfly.com.bd/API-Order-Tracking'

export async function issuePathaoToken(creds: {
  clientId: string
  clientSecret: string
  username: string
  password: string
}): Promise<{ accessToken: string; refreshToken?: string; expiresAt?: number }> {
  const res = await fetch(`${PATHAO_BASE}/aladdin/api/v1/issue-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      grant_type: 'password',
      username: creds.username,
      password: creds.password,
    }),
    signal: AbortSignal.timeout(10000),
  })

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok || typeof data.access_token !== 'string' || !data.access_token) {
    const msg =
      (typeof data.message === 'string' && data.message) ||
      (typeof data.error_description === 'string' && data.error_description) ||
      'Invalid Pathao credentials. Check Client ID, Client Secret, Username, and Password.'
    throw new CourierApiError(msg, res.status >= 500 ? 502 : 400)
  }

  const expiresInSec = Number(data.expires_in)
  return {
    accessToken: data.access_token,
    refreshToken: typeof data.refresh_token === 'string' ? data.refresh_token : undefined,
    expiresAt: Number.isFinite(expiresInSec) && expiresInSec > 0 ? Date.now() + expiresInSec * 1000 : undefined,
  }
}

export async function verifyRedxToken(accessToken: string): Promise<void> {
  const res = await fetch(`${REDX_BASE}/areas`, {
    method: 'GET',
    headers: {
      'API-ACCESS-TOKEN': `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  })

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const msg =
      (typeof data.message === 'string' && data.message) ||
      (typeof data.error === 'string' && data.error) ||
      'Invalid RedX API access token.'
    throw new CourierApiError(msg, res.status >= 500 ? 502 : 400)
  }
}

export async function fetchPathaoOrderStatus(
  accessToken: string,
  consignmentId: string,
): Promise<{ status: number; nextStatus: NormalizedSyncStatus | null }> {
  const res = await fetch(`${PATHAO_BASE}/aladdin/api/v1/orders/${encodeURIComponent(consignmentId)}/info`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  })

  if (!res.ok) {
    return { status: res.status, nextStatus: null }
  }

  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
  const nested = (body.data && typeof body.data === 'object' ? body.data : body) as Record<string, unknown>
  const rawStatus =
    (typeof nested.order_status === 'string' && nested.order_status) ||
    (typeof nested.order_status_slug === 'string' && nested.order_status_slug) ||
    (typeof body.order_status === 'string' && body.order_status) ||
    ''

  if (!rawStatus) return { status: res.status, nextStatus: null }
  return { status: res.status, nextStatus: mapPathaoDeliveryStatus(rawStatus) }
}

export async function fetchRedxParcelStatus(
  accessToken: string,
  trackingCode: string,
): Promise<NormalizedSyncStatus | null> {
  const res = await fetch(`${REDX_BASE}/parcel/info/${encodeURIComponent(trackingCode)}`, {
    method: 'GET',
    headers: {
      'API-ACCESS-TOKEN': `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  })

  if (!res.ok) return null
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
  const parcel = (body.parcel && typeof body.parcel === 'object' ? body.parcel : body) as Record<string, unknown>
  const rawStatus =
    (typeof parcel.status === 'string' && parcel.status) ||
    (typeof body.status === 'string' && body.status) ||
    ''

  return rawStatus ? mapRedxDeliveryStatus(rawStatus) : null
}

export async function fetchPaperflyOrderStatus(
  creds: PaperflyCredentials,
  referenceNumber: string,
): Promise<NormalizedSyncStatus | null> {
  const basic = Buffer.from(`${creds.username}:${creds.password}`).toString('base64')
  const res = await fetch(PAPERFLY_TRACK_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      paperflykey: creds.apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ ReferenceNumber: referenceNumber }),
    signal: AbortSignal.timeout(10000),
  })

  if (!res.ok) return null
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
  const success = (body.success && typeof body.success === 'object' ? body.success : body) as Record<string, unknown>
  const trackingList = Array.isArray(success.trackingStatus) ? success.trackingStatus : []
  const latest =
    trackingList.length > 0 && typeof trackingList[0] === 'object' && trackingList[0] !== null
      ? (trackingList[0] as Record<string, unknown>)
      : null

  const rawStatus =
    (latest && typeof latest.Status === 'string' && latest.Status) ||
    (latest && typeof latest.status === 'string' && latest.status) ||
    (typeof success.status === 'string' && success.status) ||
    (typeof body.status === 'string' && body.status) ||
    ''

  return rawStatus ? mapPaperflyDeliveryStatus(rawStatus) : null
}

export class CourierApiError extends Error {
  statusCode: number
  constructor(message: string, statusCode = 400) {
    super(message)
    this.statusCode = statusCode
  }
}
