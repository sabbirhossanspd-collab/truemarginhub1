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
  type AuthUser,
} from './lib/api'

export type Page = 'overview' | 'products' | 'orders' | 'expenses'
export type Route = 'login' | Page

const allRoutes: Route[] = ['login', 'overview', 'products', 'orders', 'expenses']

type Toast = { id: number; title: string; body?: string; tone?: 'success' | 'info' | 'warning' }

interface Ctx {
  route: Route
  navigate: (r: Route) => void
  range: RangeKey
  setRange: (r: RangeKey) => void
  user: AuthUser | null
  loginSession: (token: string, user: AuthUser) => void
  logout: () => void
  toast: (t: Omit<Toast, 'id'>) => void
}

const AppCtx = createContext<Ctx | null>(null)
export const useApp = () => {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside provider')
  return c
}

const parseHash = (): Route => {
  const raw = window.location.hash.replace('#/', '').split('?')[0]
  return allRoutes.includes(raw as Route) ? (raw as Route) : 'login'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())
  const [route, setRoute] = useState<Route>(() => {
    const token = getStoredToken()
    const parsed = parseHash()
    if (!token) return 'login'
    return parsed === 'login' ? 'overview' : parsed
  })
  const [range, setRange] = useState<RangeKey>('30D')
  const [toasts, setToasts] = useState<Toast[]>([])

  const navigate = useCallback((r: Route) => {
    setRoute(r)
    window.location.hash = `/${r}`
    window.scrollTo({ top: 0 })
  }, [])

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
    navigate('login')
  }, [navigate])

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null)
      setRoute('login')
      window.location.hash = '#/login'
    })
  }, [])

  // Validate persisted token on mount
  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      if (route !== 'login') navigate('login')
      return
    }
    authApi
      .me()
      .then((res) => {
        setUser(res.user)
        setStoredAuth(token, res.user)
      })
      .catch(() => {
        clearStoredAuth()
        setUser(null)
        navigate('login')
      })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onHash = () => {
      const next = parseHash()
      if (!getStoredToken() && next !== 'login') {
        setRoute('login')
        window.location.hash = '#/login'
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
    }),
    [route, navigate, range, user, loginSession, logout, toast],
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
