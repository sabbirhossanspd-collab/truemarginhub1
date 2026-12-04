import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { type RangeKey } from './data'
import {
  authApi,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  registerUnauthorizedHandler,
  setStoredAuth,
  settingsApi,
  type AuthUser,
  type SystemSettingsRecord,
} from './lib/api'

export type Page = 'overview' | 'products' | 'orders' | 'expenses'
export type AdminRoute = 'admin' | 'admin/users' | 'admin/logs' | 'admin/settings'
export type Route = 'landing' | 'login' | 'privacy' | Page | AdminRoute

const allRoutes: Route[] = [
  'landing',
  'login',
  'privacy',
  'overview',
  'products',
  'orders',
  'expenses',
  'admin',
  'admin/users',
  'admin/logs',
  'admin/settings',
]
const publicRoutes: Route[] = ['landing', 'login', 'privacy']

export const isAdminRoute = (r: Route): r is AdminRoute =>
  r === 'admin' || r === 'admin/users' || r === 'admin/logs' || r === 'admin/settings'

const DEFAULT_SETTINGS: SystemSettingsRecord = {
  announcementText: '',
  announcementEnabled: false,
  defaultUsdBdtRate: 126.5,
  defaultCodFeePct: 1.0,
}

type Toast = { id: number; title: string; body?: string; tone?: 'success' | 'info' | 'warning' }

interface Ctx {
  route: Route
  navigate: (r: Route, query?: string) => void
  range: RangeKey
  setRange: (r: RangeKey) => void
  user: AuthUser | null
  loginSession: (token: string, user: AuthUser) => void
  logout: () => void
  toast: (t: Omit<Toast, 'id'>) => void
  systemSettings: SystemSettingsRecord
  refreshSystemSettings: () => Promise<void>
}

const AppCtx = createContext<Ctx | null>(null)
export const useApp = () => {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside provider')
  return c
}

const parseHash = (): Route => {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '')
  if (raw) {
    if (raw === 'register') return 'login'
    return allRoutes.includes(raw as Route) ? (raw as Route) : 'landing'
  }
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase()
  if (path === 'privacy') return 'privacy'
  if (path === 'register' || path === 'login') return 'login'
  if (allRoutes.includes(path as Route)) return path as Route
  return 'landing'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())
  const [route, setRoute] = useState<Route>(() => {
    const token = getStoredToken()
    const parsed = parseHash()
    if (!token) return publicRoutes.includes(parsed) ? parsed : 'landing'
    return parsed === 'login' || parsed === 'landing' ? 'overview' : parsed
  })
  const [range, setRange] = useState<RangeKey>('30D')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [systemSettings, setSystemSettings] = useState<SystemSettingsRecord>(DEFAULT_SETTINGS)

  const refreshSystemSettings = useCallback(async () => {
    try {
      const s = await settingsApi.getPublic()
      setSystemSettings(s)
    } catch {
      // Keep default presets if settings endpoint is unavailable
    }
  }, [])

  const navigate = useCallback((r: Route, query?: string) => {
    setRoute(r)
    window.location.hash = r === 'landing' ? '/' : `/${r}${query ? `?${query}` : ''}`
    window.scrollTo({ top: 0 })
  }, [])

  useEffect(() => {
    const titles: Record<Route, string> = {
      landing: 'TrueMarginHub — True Net Profit Calculator for F-Commerce',
      login: 'Sign In — TrueMarginHub',
      privacy: 'Privacy Policy — TrueMarginHub',
      overview: 'Dashboard — TrueMarginHub',
      products: 'Products & COGS — TrueMarginHub',
      orders: 'Orders & Couriers — TrueMarginHub',
      expenses: 'Ad Spend & Expenses — TrueMarginHub',
      admin: 'Admin Overview — TrueMarginHub',
      'admin/users': 'User Management — TrueMarginHub Admin',
      'admin/logs': 'Uploads & API Logs — TrueMarginHub Admin',
      'admin/settings': 'System Settings — TrueMarginHub Admin',
    }
    document.title = titles[route]
  }, [route])

  const loginSession = useCallback(
    (token: string, nextUser: AuthUser) => {
      setStoredAuth(token, nextUser)
      setUser(nextUser)
      navigate('overview')
    },
    [navigate],
  )

  const logout = useCallback(() => {
    clearStoredAuth()
    setUser(null)
    navigate('landing')
  }, [navigate])

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null)
      setRoute('login')
      window.location.hash = '#/login'
    })
  }, [])

  // Validate persisted token & load public settings on mount
  useEffect(() => {
    void refreshSystemSettings()

    const token = getStoredToken()
    if (!token) {
      if (!publicRoutes.includes(route)) navigate('landing')
      return
    }
    authApi
      .me()
      .then((res) => {
        setUser(res.user)
        setStoredAuth(token, res.user)
        if (isAdminRoute(route) && !res.user.isAdmin) {
          navigate('landing')
        }
      })
      .catch(() => {
        clearStoredAuth()
        setUser(null)
        navigate('landing')
      })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Enforce client-side admin guard whenever route or user changes
  useEffect(() => {
    if (isAdminRoute(route) && user && !user.isAdmin) {
      navigate('landing')
    }
  }, [route, user, navigate])

  useEffect(() => {
    const onHash = () => {
      const next = parseHash()
      if (!getStoredToken() && !publicRoutes.includes(next)) {
        setRoute('landing')
        window.location.hash = '#/'
        return
      }
      if (isAdminRoute(next) && !getStoredUser()?.isAdmin) {
        setRoute('landing')
        window.location.hash = '#/'
        return
      }
      setRoute(next)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const toast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random()
    setToasts((ts) => [...ts, { ...t, id }])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 3800)
  }, [])

  const value = useMemo<Ctx>(
    () => ({
      route,
      navigate,
      range,
      setRange,
      user,
      loginSession,
      logout,
      toast,
      systemSettings,
      refreshSystemSettings,
    }),
    [route, navigate, range, user, loginSession, logout, toast, systemSettings, refreshSystemSettings],
  )

  return (
    <AppCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-20 z-[80] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2 md:bottom-6">
        {toasts.map((t) => {
          const Icon = t.tone === 'warning' ? TriangleAlert : t.tone === 'info' ? Info : CheckCircle2
          const color = t.tone === 'warning' ? 'text-warning' : t.tone === 'info' ? 'text-primary-hi' : 'text-success'
          return (
            <div key={t.id} role="status" className="pointer-events-auto flex animate-rise items-start gap-3 rounded-card border border-line bg-elevated p-3.5 shadow-pop">
              <Icon className={`mt-0.5 size-4 shrink-0 ${color}`} />
              <div className="min-w-0 flex-1">
                <div className="text-body font-medium text-fg">{t.title}</div>
                {t.body && <div className="mt-0.5 text-meta text-muted">{t.body}</div>}
              </div>
              <button onClick={() => setToasts((ts) => ts.filter((x) => x.id !== t.id))} className="text-subtle hover:text-fg" aria-label="Dismiss">
                <X className="size-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </AppCtx.Provider>
  )
}
