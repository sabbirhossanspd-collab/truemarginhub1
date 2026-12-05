export interface AuthUser {
  id: string
  email: string
  name: string
  businessName: string
  role?: string
  plan?: string
  status?: string
  isAdmin?: boolean
  createdAt?: string
}

export interface ProductRecord {
  id: string
  name: string
  sku: string
  sellingPrice: number
  cogs: number
  packagingCost: number
  createdAt: string
  updatedAt: string
}

export type BackendOrderStatus = 'PENDING' | 'DELIVERED' | 'RETURNED' | 'CANCELLED'

export interface OrderRecord {
  id: string
  orderNumber: string
  customerName: string
  customerPhone: string | null
  city: string | null
  productId: string | null
  sku: string
  productName: string
  quantity: number
  courier: string
  consignmentId: string | null
  trackingCode: string | null
  status: BackendOrderStatus
  codAmount: number
  courierFee: number
  codFee: number
  returnFee: number
  cogsSnapshot: number
  orderDate: string
  createdAt: string
}

export type ExpenseCategory = 'AD_SPEND' | 'FIXED' | 'OTHER'

export interface ExpenseRecord {
  id: string
  title: string
  category: ExpenseCategory
  amount: number
  date: string
  notes: string | null
  createdAt: string
}

export interface TrueMarginResponse {
  range: 'today' | '7d' | '30d'
  startDate: string
  endDate: string
  counts: {
    totalOrders: number
    deliveredOrders: number
    returnedOrders: number
    pendingOrders: number
    cancelledOrders: number
    returnRatePct: number
  }
  waterfall: {
    grossRevenue: number
    cogsAndPackaging: number
    courierAndCodFees: number
    returnLoss: number
    adSpend: number
    fixedAndOtherExpenses: number
    trueNetProfit: number
    trueNetMarginPct: number
  }
  skuBreakdown: {
    sku: string
    productName: string
    deliveredCount: number
    returnedCount: number
    pendingCount: number
    returnRatePct: number
    revenue: number
    cogs: number
    courierAndReturnCost: number
    netContribution: number
    marginPct: number
  }[]
  dailySeries: {
    label: string
    revenue: number
    profit: number
  }[]
}

const TOKEN_KEY = 'tmh_token'
const USER_KEY = 'tmh_user'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

export function setStoredAuth(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

let unauthorizedHandler: (() => void) | null = null
export function registerUnauthorizedHandler(fn: () => void) {
  unauthorizedHandler = fn
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })

  if (
    res.status === 401 &&
    !path.startsWith('/api/auth/login') &&
    !path.startsWith('/api/auth/register') &&
    !path.startsWith('/api/auth/google')
  ) {
    clearStoredAuth()
    if (unauthorizedHandler) unauthorizedHandler()
    else window.location.hash = '#/login'
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`)
  }
  return data as T
}

export const authApi = {
  login: (body: { email: string; password: string }) =>
    apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  register: (body: { name: string; businessName: string; email: string; password: string }) =>
    apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  google: (credential: string) =>
    apiFetch<{ token: string; user: AuthUser }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),
  me: () => apiFetch<{ user: AuthUser }>('/api/auth/me'),
}

export const productsApi = {
  list: () => apiFetch<{ products: ProductRecord[] }>('/api/products'),
  create: (body: { name: string; sku: string; sellingPrice: number; cogs: number; packagingCost: number }) =>
    apiFetch<{ product: ProductRecord }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: Partial<{ name: string; sku: string; sellingPrice: number; cogs: number; packagingCost: number }>) =>
    apiFetch<{ product: ProductRecord }>(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    apiFetch<{ deleted: boolean; id: string }>(`/api/products/${id}`, {
      method: 'DELETE',
    }),
}

export const ordersApi = {
  list: (params?: { status?: string; courier?: string }) => {
    const qs = new URLSearchParams()
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status)
    if (params?.courier && params.courier !== 'ALL') qs.set('courier', params.courier)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return apiFetch<{ orders: OrderRecord[] }>(`/api/orders${suffix}`)
  },
  create: (body: {
    orderId?: string
    productId?: string
    sku?: string
    productName?: string
    customerName?: string
    customerPhone?: string
    city?: string
    quantity: number
    codAmount: number
    courierFee: number
    codFee: number
    returnFee?: number
    status: BackendOrderStatus
    courierName: string
    consignmentId?: string
    trackingCode?: string
    orderDate?: string
  }) =>
    apiFetch<{ order: OrderRecord }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: Partial<{ status: BackendOrderStatus; courierFee: number; codFee: number; returnFee: number; codAmount: number; courierName: string }>) =>
    apiFetch<{ order: OrderRecord }>(`/api/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  importCsv: (body: { courier?: string; csv?: string; rows?: Record<string, unknown>[] }) =>
    apiFetch<{ imported: number; updated: number; skipped: number; totalProcessed: number; orders: OrderRecord[] }>('/api/orders/import-csv', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
}

export const expensesApi = {
  list: () => apiFetch<{ expenses: ExpenseRecord[] }>('/api/expenses'),
  create: (body: { date?: string; category: ExpenseCategory; amount: number; title?: string; note?: string }) =>
    apiFetch<{ expense: ExpenseRecord }>('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    apiFetch<{ deleted: boolean; id: string }>(`/api/expenses/${id}`, {
      method: 'DELETE',
    }),
}

export interface SteadfastStatusResponse {
  connected: boolean
  maskedApiKey: string | null
  hasSecretKey: boolean
  webhookUrl: string | null
}

export interface SteadfastConnectResponse {
  connected: boolean
  currentBalance: number
  maskedApiKey: string | null
  webhookUrl: string | null
}

export interface SteadfastSyncResponse {
  checked: number
  updated: number
  deliveredUpdated: number
  returnedUpdated: number
}

export type CourierProviderKey = 'PATHAO' | 'REDX' | 'PAPERFLY'

export interface CourierProviderStatus {
  provider: CourierProviderKey
  isConnected: boolean
  maskedCredentials: Record<string, string | boolean | null>
  webhookUrl: string | null
  updatedAt: string | null
}

export interface CourierIntegrationsResponse {
  couriers: Record<CourierProviderKey, CourierProviderStatus>
}

export interface CourierSyncResponse {
  provider: CourierProviderKey
  checked: number
  updated: number
  deliveredUpdated: number
  returnedUpdated: number
}

export const integrationsApi = {
  steadfast: {
    getStatus: () => apiFetch<SteadfastStatusResponse>('/api/integrations/steadfast'),
    connect: (body: { apiKey: string; secretKey: string }) =>
      apiFetch<SteadfastConnectResponse>('/api/integrations/steadfast', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    sync: () =>
      apiFetch<SteadfastSyncResponse>('/api/integrations/steadfast/sync', {
        method: 'POST',
      }),
  },
  couriers: {
    getStatus: () => apiFetch<CourierIntegrationsResponse>('/api/integrations/couriers'),
    connect: (provider: CourierProviderKey, body: Record<string, string | undefined>) =>
      apiFetch<CourierProviderStatus>(`/api/integrations/couriers/${provider.toLowerCase()}`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    sync: (provider: CourierProviderKey) =>
      apiFetch<CourierSyncResponse>(`/api/integrations/couriers/${provider.toLowerCase()}/sync`, {
        method: 'POST',
      }),
  },
}

export const financeApi = {
  getTrueMargin: (range: 'today' | '7d' | '30d') =>
    apiFetch<TrueMarginResponse>(`/api/finance/true-margin?range=${range}`),
}

export interface SystemSettingsRecord {
  id?: string
  announcementText: string
  announcementEnabled: boolean
  defaultUsdBdtRate: number
  defaultCodFeePct: number
  seoTitle?: string
  seoDescription?: string
  ogImageUrl?: string
  metaPixelId?: string
  ga4MeasurementId?: string
  googleSiteVerification?: string
  facebookDomainVerification?: string
  updatedAt?: string
}

export interface AdminOverviewResponse {
  kpis: {
    totalUsers: number
    newUsersLast7d: number
    totalCsvUploads: number
    activeCourierConnections: number
  }
  recentUsers: {
    id: string
    name: string
    email: string
    businessName: string
    authProvider: 'Google' | 'Email' | 'Google + Email'
    plan: string
    status: string
    createdAt: string
  }[]
  recentActivity: {
    id: string
    userEmail: string
    businessName: string
    source: string
    courier: string
    rowCount: number
    updatedCount: number
    status: string
    errorMessage: string | null
    createdAt: string
  }[]
}

export interface AdminUserItem {
  id: string
  name: string
  email: string
  businessName: string
  role: 'user' | 'admin'
  plan: 'free' | 'beta' | 'pro'
  status: 'active' | 'suspended'
  authProvider: 'Google' | 'Email' | 'Google + Email'
  createdAt: string
  lastLoginAt: string | null
  usage: {
    orders: number
    csvUploads: number
    apiSyncs: number
    connectedCouriers: number
  }
}

export interface AdminUsersResponse {
  users: AdminUserItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface AdminLogItem {
  id: string
  userId: string
  userEmail: string
  businessName: string
  source: 'CSV_UPLOAD' | 'API_SYNC' | string
  courier: string
  rowCount: number
  updatedCount: number
  status: 'SUCCESS' | 'FAILED' | string
  errorMessage: string | null
  createdAt: string
}

export interface AdminLogsResponse {
  logs: AdminLogItem[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export const settingsApi = {
  getPublic: () => apiFetch<SystemSettingsRecord>('/api/settings/public'),
}

export const adminApi = {
  getOverview: () => apiFetch<AdminOverviewResponse>('/api/admin/overview'),
  getUsers: (params?: { search?: string; plan?: string; status?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.plan && params.plan !== 'all') qs.set('plan', params.plan)
    if (params?.status && params.status !== 'all') qs.set('status', params.status)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return apiFetch<AdminUsersResponse>(`/api/admin/users${suffix}`)
  },
  updateUser: (id: string, body: Partial<{ plan: 'free' | 'beta' | 'pro'; status: 'active' | 'suspended'; role: 'user' | 'admin' }>) =>
    apiFetch<{ user: AdminUserItem }>(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getLogs: (params?: { source?: string; status?: string; search?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams()
    if (params?.source && params.source !== 'ALL') qs.set('source', params.source)
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status)
    if (params?.search) qs.set('search', params.search)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return apiFetch<AdminLogsResponse>(`/api/admin/logs${suffix}`)
  },
  getSettings: () => apiFetch<{ settings: SystemSettingsRecord }>('/api/admin/settings'),
  updateSettings: (body: {
    announcementText: string
    announcementEnabled: boolean
    defaultUsdBdtRate: number
    defaultCodFeePct: number
    seoTitle: string
    seoDescription: string
    ogImageUrl: string
    metaPixelId: string
    ga4MeasurementId: string
    googleSiteVerification: string
    facebookDomainVerification: string
  }) =>
    apiFetch<{ settings: SystemSettingsRecord }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
}
