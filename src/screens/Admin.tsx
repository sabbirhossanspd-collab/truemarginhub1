import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Globe,
  LayoutGrid,
  Link2,
  LogOut,
  Menu,
  Megaphone,
  Search,
  Settings,
  Shield,
  Sliders,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { Badge, Button, Card, CardHeader, EmptyState, Logo, MetricCard, Skeleton, TextField, cx } from '../components/ui'
import { Modal } from '../components/overlay'
import { useApp, type AdminRoute } from '../store'
import { isValidGa4Id, isValidMetaPixelId } from '../lib/tracking'
import {
  adminApi,
  type AdminLogsResponse,
  type AdminOverviewResponse,
  type AdminUserItem,
  type AdminUsersResponse,
} from '../lib/api'

const ADMIN_TABS: { id: AdminRoute; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'admin', label: 'Overview', icon: LayoutGrid },
  { id: 'admin/users', label: 'Users', icon: Users },
  { id: 'admin/logs', label: 'Uploads & API Logs', icon: FileSpreadsheet },
  { id: 'admin/settings', label: 'Settings', icon: Settings },
]

function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return 'Never'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function fmtDate(iso: string | null | undefined) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function Admin() {
  const { route, navigate, user, logout, toast, refreshSystemSettings } = useApp()
  const activeTab: AdminRoute =
    route === 'admin/users' || route === 'admin/logs' || route === 'admin/settings' ? route : 'admin'

  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // Overview state
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null)
  const [loadingOverview, setLoadingOverview] = useState(false)

  // Users state
  const [usersData, setUsersData] = useState<AdminUsersResponse | null>(null)
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [userPlanFilter, setUserPlanFilter] = useState('all')
  const [userStatusFilter, setUserStatusFilter] = useState('all')
  const [userPage, setUserPage] = useState(1)
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null)
  const [inspectUser, setInspectUser] = useState<AdminUserItem | null>(null)

  // Logs state
  const [logsData, setLogsData] = useState<AdminLogsResponse | null>(null)
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [logSourceFilter, setLogSourceFilter] = useState('ALL')
  const [logStatusFilter, setLogStatusFilter] = useState('ALL')
  const [logSearch, setLogSearch] = useState('')
  const [logPage, setLogPage] = useState(1)

  // Settings state
  const [announcementText, setAnnouncementText] = useState('')
  const [announcementEnabled, setAnnouncementEnabled] = useState(false)
  const [defaultUsdBdtRate, setDefaultUsdBdtRate] = useState('126.5')
  const [defaultCodFeePct, setDefaultCodFeePct] = useState('1')
  const [seoTitle, setSeoTitle] = useState('TrueMarginHub — True Net Profit Calculator for F-Commerce')
  const [seoDescription, setSeoDescription] = useState('')
  const [ogImageUrl, setOgImageUrl] = useState('https://www.truemarginhub.store/og-image.png?v=3')
  const [metaPixelId, setMetaPixelId] = useState('')
  const [ga4MeasurementId, setGa4MeasurementId] = useState('')
  const [googleSiteVerification, setGoogleSiteVerification] = useState('')
  const [facebookDomainVerification, setFacebookDomainVerification] = useState('')
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [loadingSettings, setLoadingSettings] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true)
    try {
      const res = await adminApi.getOverview()
      setOverview(res)
    } catch (err) {
      toast({ title: 'Failed to load admin overview', body: err instanceof Error ? err.message : 'Access error', tone: 'warning' })
    } finally {
      setLoadingOverview(false)
    }
  }, [toast])

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true)
    try {
      const res = await adminApi.getUsers({
        search: userSearch.trim() || undefined,
        plan: userPlanFilter,
        status: userStatusFilter,
        page: userPage,
        limit: 12,
      })
      setUsersData(res)
    } catch (err) {
      toast({ title: 'Failed to load users', body: err instanceof Error ? err.message : 'Error', tone: 'warning' })
    } finally {
      setLoadingUsers(false)
    }
  }, [userSearch, userPlanFilter, userStatusFilter, userPage, toast])

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true)
    try {
      const res = await adminApi.getLogs({
        source: logSourceFilter,
        status: logStatusFilter,
        search: logSearch.trim() || undefined,
        page: logPage,
        limit: 20,
      })
      setLogsData(res)
    } catch (err) {
      toast({ title: 'Failed to load sync logs', body: err instanceof Error ? err.message : 'Error', tone: 'warning' })
    } finally {
      setLoadingLogs(false)
    }
  }, [logSourceFilter, logStatusFilter, logSearch, logPage, toast])

  const loadSettings = useCallback(async () => {
    setLoadingSettings(true)
    setSettingsError(null)
    try {
      const res = await adminApi.getSettings()
      setAnnouncementText(res.settings.announcementText)
      setAnnouncementEnabled(res.settings.announcementEnabled)
      setDefaultUsdBdtRate(String(res.settings.defaultUsdBdtRate))
      setDefaultCodFeePct(String(res.settings.defaultCodFeePct))
      setSeoTitle(res.settings.seoTitle || 'TrueMarginHub — True Net Profit Calculator for F-Commerce')
      setSeoDescription(res.settings.seoDescription || '')
      setOgImageUrl(res.settings.ogImageUrl || '')
      setMetaPixelId(res.settings.metaPixelId || '')
      setGa4MeasurementId(res.settings.ga4MeasurementId || '')
      setGoogleSiteVerification(res.settings.googleSiteVerification || '')
      setFacebookDomainVerification(res.settings.facebookDomainVerification || '')
    } catch (err) {
      toast({ title: 'Failed to load settings', body: err instanceof Error ? err.message : 'Error', tone: 'warning' })
    } finally {
      setLoadingSettings(false)
    }
  }, [toast])

  useEffect(() => {
    if (!user?.isAdmin) return
    if (activeTab === 'admin') void loadOverview()
    else if (activeTab === 'admin/users') void loadUsers()
    else if (activeTab === 'admin/logs') void loadLogs()
    else if (activeTab === 'admin/settings') void loadSettings()
  }, [activeTab, user?.isAdmin, loadOverview, loadUsers, loadLogs, loadSettings])

  const handleUpdateUser = async (
    target: AdminUserItem,
    patch: Partial<{ plan: 'free' | 'beta' | 'pro'; status: 'active' | 'suspended' }>,
  ) => {
    setUpdatingUserId(target.id)
    try {
      await adminApi.updateUser(target.id, patch)
      toast({
        title: 'User updated',
        body: `${target.email} updated successfully.`,
      })
      await loadUsers()
    } catch (err) {
      toast({
        title: 'Update failed',
        body: err instanceof Error ? err.message : 'Could not update user',
        tone: 'warning',
      })
    } finally {
      setUpdatingUserId(null)
    }
  }

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault()
    setSettingsError(null)

    const cleanPixel = metaPixelId.trim()
    const cleanGa4 = ga4MeasurementId.trim().toUpperCase()
    if (cleanPixel && !isValidMetaPixelId(cleanPixel)) {
      setSettingsError('Meta Pixel ID must contain digits only (5–25 digits).')
      return
    }
    if (cleanGa4 && !isValidGa4Id(cleanGa4)) {
      setSettingsError('GA4 Measurement ID must look like G-XXXXXXXXXX.')
      return
    }

    setSavingSettings(true)
    try {
      await adminApi.updateSettings({
        announcementText: announcementText.trim(),
        announcementEnabled,
        defaultUsdBdtRate: Number(defaultUsdBdtRate) || 126.5,
        defaultCodFeePct: Number(defaultCodFeePct) || 1,
        seoTitle: seoTitle.trim(),
        seoDescription: seoDescription.trim(),
        ogImageUrl: ogImageUrl.trim(),
        metaPixelId: cleanPixel,
        ga4MeasurementId: cleanGa4,
        googleSiteVerification: googleSiteVerification.trim(),
        facebookDomainVerification: facebookDomainVerification.trim(),
      })
      await refreshSystemSettings()
      toast({
        title: 'Settings & Tracking saved',
        body: 'Announcement banner, SEO metadata, and tracking IDs are live.',
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Validation error'
      setSettingsError(msg)
      toast({
        title: 'Failed to save settings',
        body: msg,
        tone: 'warning',
      })
    } finally {
      setSavingSettings(false)
    }
  }

  if (!user?.isAdmin) {
    return null
  }

  const renderSidebar = (onNav?: () => void) => (
    <aside className="flex h-full w-[256px] flex-col border-r border-line bg-sidebar">
      <div className="flex h-16 items-center justify-between border-b border-line-soft px-4">
        <Logo size="sm" />
        <Badge color="#7567F8">Admin</Badge>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Admin navigation">
        <div className="px-3 pb-2 text-micro font-medium tracking-[0.08em] text-subtle uppercase">Control Plane</div>
        {ADMIN_TABS.map((tab) => {
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                navigate(tab.id)
                onNav?.()
              }}
              className={cx(
                'flex h-10 w-full items-center gap-3 rounded-control px-3 text-body font-medium transition-all',
                active
                  ? 'bg-[linear-gradient(90deg,rgba(117,103,248,.24),rgba(117,103,248,.06))] text-fg shadow-[inset_0_0_0_1px_rgba(117,103,248,.25)]'
                  : 'text-muted hover:bg-white/[0.04] hover:text-fg',
              )}
            >
              <tab.icon className={cx('size-[18px] shrink-0', active ? 'text-primary-hi' : 'text-subtle')} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="border-t border-line-soft p-3 space-y-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            navigate('overview')
            onNav?.()
          }}
          className="w-full justify-start"
        >
          <ArrowLeft className="size-3.5 text-muted" />
          Back to App Workspace
        </Button>
        <div className="flex items-center justify-between px-2 pt-1 text-micro text-subtle">
          <span className="truncate">{user.email}</span>
          <Button type="button" size="sm" variant="danger" onClick={logout} className="!h-7 !px-2 ml-2 shrink-0" title="Sign out" aria-label="Sign out">
            <LogOut className="size-3.5" />
          </Button>
        </div>
      </div>
    </aside>
  )

  return (
    <div className="flex min-h-screen bg-bg text-fg">
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">{renderSidebar()}</div>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal>
          <div className="absolute inset-0 bg-[#05080F]/70" onClick={() => setMobileNavOpen(false)} />
          <div className="relative h-full w-fit shadow-pop">
            {renderSidebar(() => setMobileNavOpen(false))}
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 -right-12 flex size-9 items-center justify-center rounded-full border border-white/12 bg-[#161B2E] text-muted hover:text-fg"
              aria-label="Close admin menu"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-bg/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-full border border-white/12 bg-[#161B2E] text-muted hover:text-fg lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </button>
            <div className="flex items-center gap-2">
              <Shield className="size-4 text-primary-hi" />
              <span className="text-body font-semibold text-fg">TrueMarginHub Admin</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge color="#31C48D">Server-Verified Admin</Badge>
            <Button size="sm" variant="secondary" onClick={() => navigate('overview')}>
              <ArrowLeft className="size-3.5" /> Workspace
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'admin' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-fg sm:text-h1">Platform Overview</h1>
                <p className="mt-1 text-body text-muted">Cross-merchant growth, CSV reconciliations, and active courier API connections.</p>
              </div>

              {loadingOverview && !overview ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-[118px] rounded-card" />
                  ))}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard label="Total Users" icon={<Users className="size-5" />} value={overview?.kpis.totalUsers ?? 0} foot="Registered stores" />
                    <MetricCard
                      label="New Users (Last 7 Days)"
                      icon={<UserPlus className="size-5" />}
                      iconColor="#31C48D"
                      value={overview?.kpis.newUsersLast7d ?? 0}
                      foot="Weekly signup velocity"
                    />
                    <MetricCard
                      label="Total CSV Uploads"
                      icon={<FileSpreadsheet className="size-5" />}
                      iconColor="#4E9BFF"
                      value={overview?.kpis.totalCsvUploads ?? 0}
                      foot="Courier reports imported"
                    />
                    <MetricCard
                      label="Active Courier APIs"
                      icon={<Link2 className="size-5" />}
                      iconColor="#F4B860"
                      value={overview?.kpis.activeCourierConnections ?? 0}
                      foot="Steadfast, Pathao, RedX, Paperfly"
                    />
                  </div>

                  <div className="grid gap-5 lg:grid-cols-2">
                    <Card className="overflow-hidden">
                      <CardHeader
                        title="5 Most Recent Signups"
                        subtitle="Newest F-commerce workspaces"
                        action={
                          <Button size="sm" variant="ghost" onClick={() => navigate('admin/users')}>
                            View all
                          </Button>
                        }
                      />
                      {overview?.recentUsers.length === 0 ? (
                        <EmptyState icon={<Users className="size-5" />} title="No users yet" body="Signups will appear here." />
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-body">
                            <thead>
                              <tr className="border-y border-line bg-white/[0.015] text-micro text-subtle">
                                <th className="px-4 py-2.5 font-medium">User / Store</th>
                                <th className="px-3 py-2.5 font-medium">Auth</th>
                                <th className="px-3 py-2.5 font-medium">Plan</th>
                                <th className="px-4 py-2.5 text-right font-medium">Joined</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line-soft">
                              {overview?.recentUsers.map((u) => (
                                <tr key={u.id} className="hover:bg-white/[0.02]">
                                  <td className="px-4 py-3">
                                    <div className="font-medium text-fg">{u.name}</div>
                                    <div className="text-micro text-muted">{u.email}</div>
                                  </td>
                                  <td className="px-3 py-3 text-micro text-muted">{u.authProvider}</td>
                                  <td className="px-3 py-3">
                                    <Badge color={u.plan === 'pro' ? '#7567F8' : u.plan === 'beta' ? '#4E9BFF' : '#929DB0'}>
                                      {u.plan.toUpperCase()}
                                    </Badge>
                                  </td>
                                  <td className="px-4 py-3 text-right text-micro text-subtle whitespace-nowrap">{fmtDate(u.createdAt)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </Card>

                    <Card className="overflow-hidden">
                      <CardHeader
                        title="Recent System Activity"
                        subtitle="Latest CSV uploads & courier API syncs"
                        action={
                          <Button size="sm" variant="ghost" onClick={() => navigate('admin/logs')}>
                            Full logs
                          </Button>
                        }
                      />
                      {overview?.recentActivity.length === 0 ? (
                        <EmptyState
                          icon={<Activity className="size-5" />}
                          title="No sync activity yet"
                          body="CSV imports and courier API sync events will appear here."
                        />
                      ) : (
                        <div className="divide-y divide-line-soft">
                          {overview?.recentActivity.map((act) => (
                            <div key={act.id} className="flex items-center justify-between gap-3 px-4 py-3 text-meta">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <Badge color={act.status === 'SUCCESS' ? '#31C48D' : '#F16B75'}>{act.source}</Badge>
                                  <span className="font-medium text-fg truncate">{act.courier}</span>
                                  <span className="text-micro text-subtle">· {act.rowCount} rows</span>
                                </div>
                                <div className="mt-1 truncate text-micro text-muted">{act.userEmail}</div>
                              </div>
                              <div className="shrink-0 text-right text-micro text-subtle">{fmtDateTime(act.createdAt)}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: USERS */}
          {activeTab === 'admin/users' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-fg sm:text-h1">Users</h1>
                  <p className="mt-1 text-body text-muted">Manage merchant plans, suspension status, and inspect usage metrics.</p>
                </div>
                <Badge color="#7567F8">{usersData?.total ?? 0} Total Users</Badge>
              </div>

              <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface p-4">
                  <div className="relative min-w-[240px] flex-1 max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                    <input
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value)
                        setUserPage(1)
                      }}
                      placeholder="Search name, email, or store..."
                      className="h-9 w-full rounded-control border border-line bg-bg pr-3 pl-9 text-body text-fg placeholder:text-subtle focus:border-primary/60 focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Filter by plan"
                    value={userPlanFilter}
                    onChange={(e) => {
                      setUserPlanFilter(e.target.value)
                      setUserPage(1)
                    }}
                    className="h-9 rounded-control border border-line bg-elevated px-3 text-meta text-fg focus:border-primary/60 focus:outline-none"
                  >
                    <option value="all">All Plans</option>
                    <option value="free">Free</option>
                    <option value="beta">Beta</option>
                    <option value="pro">Pro</option>
                  </select>
                  <select
                    aria-label="Filter by status"
                    value={userStatusFilter}
                    onChange={(e) => {
                      setUserStatusFilter(e.target.value)
                      setUserPage(1)
                    }}
                    className="h-9 rounded-control border border-line bg-elevated px-3 text-meta text-fg focus:border-primary/60 focus:outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>

                {loadingUsers ? (
                  <div className="space-y-3 p-5">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Skeleton key={i} className="h-12" />
                    ))}
                  </div>
                ) : !usersData || usersData.users.length === 0 ? (
                  <EmptyState icon={<Users className="size-5" />} title="No matching users" body="Adjust your search query or filters." />
                ) : (
                  <div className="scroll-thin overflow-x-auto">
                    <table className="w-full min-w-[960px] text-left text-body">
                      <thead>
                        <tr className="border-b border-line bg-white/[0.015] text-meta text-subtle">
                          <th className="px-4 py-3 font-medium">Name / Store</th>
                          <th className="px-3 py-3 font-medium">Email</th>
                          <th className="px-3 py-3 font-medium">Auth Provider</th>
                          <th className="px-3 py-3 font-medium">Plan</th>
                          <th className="px-3 py-3 font-medium">Status</th>
                          <th className="px-3 py-3 font-medium">Joined</th>
                          <th className="px-3 py-3 font-medium">Last Sign-In</th>
                          <th className="px-4 py-3 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line-soft">
                        {usersData.users.map((u) => {
                          const busy = updatingUserId === u.id
                          return (
                            <tr key={u.id} className="hover:bg-white/[0.02]">
                              <td className="px-4 py-3">
                                <div className="font-medium text-fg flex items-center gap-1.5">
                                  <span>{u.name}</span>
                                  {u.role === 'admin' && <Badge color="#7567F8">Admin</Badge>}
                                </div>
                                <div className="text-micro text-muted">{u.businessName}</div>
                              </td>
                              <td className="px-3 py-3 font-mono text-meta text-fg">{u.email}</td>
                              <td className="px-3 py-3 text-meta text-muted">{u.authProvider}</td>
                              <td className="px-3 py-3">
                                <select
                                  aria-label={`Plan for ${u.email}`}
                                  disabled={busy}
                                  value={u.plan}
                                  onChange={(e) => void handleUpdateUser(u, { plan: e.target.value as 'free' | 'beta' | 'pro' })}
                                  className="h-8 rounded-control border border-line bg-elevated px-2 text-meta font-medium text-fg focus:border-primary/60 focus:outline-none"
                                >
                                  <option value="free">Free</option>
                                  <option value="beta">Beta</option>
                                  <option value="pro">Pro</option>
                                </select>
                              </td>
                              <td className="px-3 py-3">
                                <Badge color={u.status === 'active' ? '#31C48D' : '#F16B75'}>
                                  {u.status === 'active' ? 'Active' : 'Suspended'}
                                </Badge>
                              </td>
                              <td className="px-3 py-3 text-micro text-muted whitespace-nowrap">{fmtDate(u.createdAt)}</td>
                              <td className="px-3 py-3 text-micro text-subtle whitespace-nowrap">{fmtDateTime(u.lastLoginAt)}</td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <Button size="sm" variant="ghost" onClick={() => setInspectUser(u)}>
                                    Usage
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant={u.status === 'active' ? 'danger' : 'soft'}
                                    loading={busy}
                                    disabled={u.id === user.id}
                                    onClick={() =>
                                      void handleUpdateUser(u, {
                                        status: u.status === 'active' ? 'suspended' : 'active',
                                      })
                                    }
                                  >
                                    {u.status === 'active' ? 'Suspend' : 'Activate'}
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {usersData && usersData.totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-line px-4 py-3 text-meta text-muted">
                    <span>
                      Page {usersData.page} of {usersData.totalPages} ({usersData.total} users)
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" disabled={userPage <= 1} onClick={() => setUserPage((p) => p - 1)}>
                        Previous
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={userPage >= usersData.totalPages}
                        onClick={() => setUserPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 3: UPLOADS & API LOGS */}
          {activeTab === 'admin/logs' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-fg sm:text-h1">Uploads &amp; API Logs</h1>
                  <p className="mt-1 text-body text-muted">Debug Steadfast, Pathao, RedX &amp; Paperfly CSV uploads and live sync errors.</p>
                </div>
                <Badge color="#4E9BFF">{logsData?.total ?? 0} Events</Badge>
              </div>

              <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface p-4">
                  <div className="relative min-w-[240px] flex-1 max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
                    <input
                      value={logSearch}
                      onChange={(e) => {
                        setLogSearch(e.target.value)
                        setLogPage(1)
                      }}
                      placeholder="Search email, courier, or error..."
                      className="h-9 w-full rounded-control border border-line bg-bg pr-3 pl-9 text-body text-fg placeholder:text-subtle focus:border-primary/60 focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Filter log source"
                    value={logSourceFilter}
                    onChange={(e) => {
                      setLogSourceFilter(e.target.value)
                      setLogPage(1)
                    }}
                    className="h-9 rounded-control border border-line bg-elevated px-3 text-meta text-fg focus:border-primary/60 focus:outline-none"
                  >
                    <option value="ALL">All Sources</option>
                    <option value="CSV_UPLOAD">CSV Upload</option>
                    <option value="API_SYNC">Courier API Sync</option>
                  </select>
                  <select
                    aria-label="Filter log status"
                    value={logStatusFilter}
                    onChange={(e) => {
                      setLogStatusFilter(e.target.value)
                      setLogPage(1)
                    }}
                    className="h-9 rounded-control border border-line bg-elevated px-3 text-meta text-fg focus:border-primary/60 focus:outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="SUCCESS">Success</option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>

                {loadingLogs ? (
                  <div className="space-y-3 p-5">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Skeleton key={i} className="h-12" />
                    ))}
                  </div>
                ) : !logsData || logsData.logs.length === 0 ? (
                  <EmptyState
                    icon={<FileSpreadsheet className="size-5" />}
                    title="No sync logs recorded yet"
                    body="CSV uploads and courier API sync runs will appear here."
                  />
                ) : (
                  <div className="scroll-thin overflow-x-auto">
                    <table className="w-full min-w-[880px] text-left text-body">
                      <thead>
                        <tr className="border-b border-line bg-white/[0.015] text-meta text-subtle">
                          <th className="px-4 py-3 font-medium">Timestamp</th>
                          <th className="px-3 py-3 font-medium">User Email</th>
                          <th className="px-3 py-3 font-medium">Source</th>
                          <th className="px-3 py-3 font-medium">Courier</th>
                          <th className="px-3 py-3 text-right font-medium">Rows / Updated</th>
                          <th className="px-3 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Error Message</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line-soft">
                        {logsData.logs.map((log) => (
                          <tr key={log.id} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-3 text-micro text-muted whitespace-nowrap">{fmtDateTime(log.createdAt)}</td>
                            <td className="px-3 py-3">
                              <div className="font-mono text-meta text-fg">{log.userEmail}</div>
                              <div className="text-micro text-subtle">{log.businessName}</div>
                            </td>
                            <td className="px-3 py-3 text-meta text-fg">{log.source === 'CSV_UPLOAD' ? 'CSV Upload' : 'API Sync'}</td>
                            <td className="px-3 py-3 text-meta text-fg">{log.courier}</td>
                            <td className="px-3 py-3 text-right font-mono tabular text-meta text-fg">
                              {log.rowCount} / <span className="text-success">{log.updatedCount}</span>
                            </td>
                            <td className="px-3 py-3">
                              <Badge color={log.status === 'SUCCESS' ? '#31C48D' : '#F16B75'}>{log.status}</Badge>
                            </td>
                            <td className="px-4 py-3 text-micro text-danger max-w-[260px] truncate">
                              {log.errorMessage || <span className="text-subtle">—</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {logsData && logsData.totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-line px-4 py-3 text-meta text-muted">
                    <span>
                      Page {logsData.page} of {logsData.totalPages} ({logsData.total} logs)
                    </span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" disabled={logPage <= 1} onClick={() => setLogPage((p) => p - 1)}>
                        Previous
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={logPage >= logsData.totalPages}
                        onClick={() => setLogPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 4: SETTINGS */}
          {activeTab === 'admin/settings' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-fg sm:text-h1">System Settings</h1>
                <p className="mt-1 text-body text-muted">Configure the global announcement banner and default profit calculator presets.</p>
              </div>

              {loadingSettings ? (
                <Skeleton className="h-[320px] rounded-card" />
              ) : (
                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <Card className="p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Megaphone className="size-4 text-primary-hi" />
                        <div>
                          <div className="text-body font-semibold text-fg">Top Announcement Banner</div>
                          <div className="text-micro text-muted">Displayed across the landing page and app workspace.</div>
                        </div>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-meta font-medium text-fg">
                        <input
                          type="checkbox"
                          checked={announcementEnabled}
                          onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                          className="size-4 rounded border-line bg-bg accent-primary"
                        />
                        Enabled
                      </label>
                    </div>

                    <TextField
                      label="Banner Message"
                      placeholder="e.g. Scheduled Steadfast webhook maintenance tonight 2:00 AM–2:15 AM BST."
                      value={announcementText}
                      onChange={(e) => setAnnouncementText(e.target.value)}
                    />
                  </Card>

                  <Card className="p-5 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <Sliders className="size-4 text-success" />
                      <div>
                        <div className="text-body font-semibold text-fg">Default Profit Calculator Presets</div>
                        <div className="text-micro text-muted">Used as baseline BDT rates across calculators.</div>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField
                        label="Default USD-to-BDT Rate (incl. VAT)"
                        type="number"
                        step="0.1"
                        min="50"
                        max="500"
                        required
                        value={defaultUsdBdtRate}
                        onChange={(e) => setDefaultUsdBdtRate(e.target.value)}
                      />
                      <TextField
                        label="Default COD Fee (%)"
                        type="number"
                        step="0.1"
                        min="0"
                        max="15"
                        required
                        value={defaultCodFeePct}
                        onChange={(e) => setDefaultCodFeePct(e.target.value)}
                      />
                    </div>
                  </Card>

                  <Card className="p-5 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <Globe className="size-4 text-blue" />
                      <div>
                        <div className="text-body font-semibold text-fg">SEO &amp; Tracking (Meta Pixel / GA4)</div>
                        <div className="text-micro text-muted">
                          Validated IDs only — never injects raw HTML. Updates take effect immediately on save.
                        </div>
                      </div>
                    </div>

                    {settingsError && (
                      <div className="rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-meta text-danger">
                        {settingsError}
                      </div>
                    )}

                    <TextField
                      label="Default SEO Title"
                      required
                      maxLength={120}
                      placeholder="TrueMarginHub — True Net Profit Calculator for F-Commerce"
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                    />

                    <label className="block">
                      <span className="mb-1.5 block text-meta font-medium text-muted">Default SEO / OG Description</span>
                      <textarea
                        rows={3}
                        required
                        maxLength={320}
                        value={seoDescription}
                        onChange={(e) => setSeoDescription(e.target.value)}
                        className="w-full rounded-control border border-line bg-bg/70 p-3 text-body text-fg focus:border-primary/60 focus:outline-none"
                      />
                    </label>

                    <TextField
                      label="Open Graph Preview Image URL (1200×630)"
                      placeholder="https://www.truemarginhub.store/og-image.png?v=3"
                      value={ogImageUrl}
                      onChange={(e) => setOgImageUrl(e.target.value)}
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField
                        label="Meta Pixel ID (digits only)"
                        placeholder="e.g. 123456789012345"
                        value={metaPixelId}
                        onChange={(e) => setMetaPixelId(e.target.value)}
                      />
                      <TextField
                        label="GA4 Measurement ID"
                        placeholder="e.g. G-XXXXXXXXXX"
                        value={ga4MeasurementId}
                        onChange={(e) => setGa4MeasurementId(e.target.value)}
                      />
                      <TextField
                        label="Google Site Verification Token"
                        placeholder="Meta tag content token"
                        value={googleSiteVerification}
                        onChange={(e) => setGoogleSiteVerification(e.target.value)}
                      />
                      <TextField
                        label="Facebook Domain Verification Token"
                        placeholder="Meta tag content token"
                        value={facebookDomainVerification}
                        onChange={(e) => setFacebookDomainVerification(e.target.value)}
                      />
                    </div>
                  </Card>

                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" loading={savingSettings}>
                      <CheckCircle2 className="size-4" /> Save Global Settings
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </main>
      </div>

      {/* User Usage Summary Modal */}
      <Modal
        open={Boolean(inspectUser)}
        onClose={() => setInspectUser(null)}
        title={inspectUser ? `${inspectUser.name} — Usage Summary` : 'User Usage'}
        description={inspectUser ? `${inspectUser.businessName} · ${inspectUser.email}` : undefined}
        size="sm"
        footer={
          <Button variant="ghost" onClick={() => setInspectUser(null)}>
            Close
          </Button>
        }
      >
        {inspectUser && (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-control border border-line bg-bg p-3">
              <div className="text-micro text-muted">Total Orders</div>
              <div className="mt-1 font-mono text-h3 font-semibold text-fg">{inspectUser.usage.orders}</div>
            </div>
            <div className="rounded-control border border-line bg-bg p-3">
              <div className="text-micro text-muted">CSV Uploads</div>
              <div className="mt-1 font-mono text-h3 font-semibold text-fg">{inspectUser.usage.csvUploads}</div>
            </div>
            <div className="rounded-control border border-line bg-bg p-3">
              <div className="text-micro text-muted">API Sync Runs</div>
              <div className="mt-1 font-mono text-h3 font-semibold text-fg">{inspectUser.usage.apiSyncs}</div>
            </div>
            <div className="rounded-control border border-line bg-bg p-3">
              <div className="text-micro text-muted">Connected Couriers</div>
              <div className="mt-1 font-mono text-h3 font-semibold text-success">{inspectUser.usage.connectedCouriers}</div>
            </div>
            <div className="col-span-2 flex items-center justify-between rounded-control border border-line bg-white/[0.02] px-3 py-2 text-micro text-muted">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="size-3.5 text-primary-hi" /> Last Sign-In
              </span>
              <span className="font-mono text-fg">{fmtDateTime(inspectUser.lastLoginAt)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
