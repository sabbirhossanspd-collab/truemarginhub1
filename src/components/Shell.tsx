import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  CalendarDays,
  Check,
  CircleHelp,
  Keyboard,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Search,
  Shield,
  ShoppingBag,
  Wallet,
  X,
} from 'lucide-react'
import { Avatar, Badge, IconButton, Logo, Skeleton, cx } from './ui'
import { LanguageToggle } from './LanguageToggle'
import { MenuDivider, MenuItem, MenuLabel, Modal, Popover } from './overlay'
import { useApp, type Page } from '../store'
import { useTranslation } from '../lib/i18n'
import type { RangeKey } from '../data'

export interface NavGroupItem {
  id: Page
  label: string
  icon: typeof LayoutGrid
}

export const navGroups: NavGroupItem[] = [
  { id: 'overview', label: 'True Margin Dashboard', icon: LayoutGrid },
  { id: 'products', label: 'Products & COGS', icon: Package },
  { id: 'orders', label: 'Orders & Reconciliation', icon: ShoppingBag },
  { id: 'expenses', label: 'Ad Spend & Expenses', icon: Wallet },
]

/* ---------------- Sidebar ---------------- */
function Sidebar({ rail, onNavigate }: { rail?: boolean; onNavigate?: () => void }) {
  const { route, navigate, user } = useApp()
  const { t } = useTranslation()
  const label = rail ? 'hidden xl:inline' : ''

  const navLabel = (id: Page) => {
    if (id === 'overview') return t('nav.overview')
    if (id === 'products') return t('nav.products')
    if (id === 'orders') return t('nav.orders')
    return t('nav.expenses')
  }

  return (
    <aside className={cx('flex h-full flex-col border-r border-line bg-sidebar', rail ? 'w-[72px] xl:w-[252px]' : 'w-[280px]')}>
      <div className={cx('flex h-16 shrink-0 items-center border-b border-line-soft', rail ? 'justify-center xl:justify-start xl:px-4' : 'px-4')}>
        <span className={rail ? 'xl:hidden' : 'hidden'}>
          <Logo compact />
        </span>
        <span className={rail ? 'hidden xl:block' : ''}>
          <Logo size="md" />
        </span>
      </div>

      <nav className="scroll-thin flex-1 space-y-1.5 overflow-y-auto px-3 py-5" aria-label="Primary">
        <div className={cx('px-3 pb-2 text-micro font-medium tracking-[0.08em] text-subtle uppercase', label, rail && 'xl:block')}>
          {t('shell.workspaceGroup')}
        </div>

        {navGroups.map((g) => {
          const active = route === g.id
          const itemLabel = navLabel(g.id)
          return (
            <button
              key={g.id}
              onClick={() => {
                navigate(g.id)
                onNavigate?.()
              }}
              title={itemLabel}
              aria-current={active ? 'page' : undefined}
              className={cx(
                'group relative flex h-10 w-full items-center gap-3 rounded-control text-body font-medium transition-all duration-150',
                rail ? 'justify-center xl:justify-start xl:px-3' : 'px-3',
                active
                  ? 'bg-[linear-gradient(90deg,rgba(117,103,248,.24),rgba(117,103,248,.06))] text-fg shadow-[inset_0_0_0_1px_rgba(117,103,248,.25)]'
                  : 'text-muted hover:bg-white/[0.04] hover:text-fg',
              )}
            >
              <g.icon className={cx('size-[18px] shrink-0 transition-colors', active ? 'text-primary-hi' : 'text-subtle group-hover:text-muted')} strokeWidth={1.75} />
              <span className={cx('flex-1 truncate text-left', label)}>{itemLabel}</span>
            </button>
          )
        })}

        {user?.isAdmin && (
          <div className="pt-4">
            <div className={cx('px-3 pb-2 text-micro font-medium tracking-[0.08em] text-subtle uppercase', label, rail && 'xl:block')}>
              {t('shell.adminGroup')}
            </div>
            <button
              onClick={() => {
                navigate('admin')
                onNavigate?.()
              }}
              title={t('shell.adminConsole')}
              className={cx(
                'group relative flex h-10 w-full items-center gap-3 rounded-control text-body font-medium transition-all duration-150 text-muted hover:bg-white/[0.04] hover:text-fg',
                rail ? 'justify-center xl:justify-start xl:px-3' : 'px-3',
              )}
            >
              <Shield className="size-[18px] shrink-0 text-primary-hi" strokeWidth={1.75} />
              <span className={cx('flex-1 truncate text-left', label)}>{t('shell.adminConsole')}</span>
            </button>
          </div>
        )}
      </nav>

      <div className={cx('m-3 rounded-card border border-line bg-surface p-3.5', rail && 'hidden xl:block')}>
        <div className="flex items-center justify-between text-meta font-medium text-fg">
          <span>{t('shell.v1Title')}</span>
          <Badge color="#31C48D">{t('shell.footerBadge')}</Badge>
        </div>
        <p className="mt-1.5 text-micro text-subtle">{t('shell.footerSub')}</p>
      </div>
    </aside>
  )
}

/* ---------------- Quick Module Search ---------------- */
function SearchResults({ q, onPick }: { q: string; onPick: () => void }) {
  const { navigate } = useApp()
  const { t } = useTranslation()
  const term = q.trim().toLowerCase()
  const getLabel = (id: Page) => {
    if (id === 'overview') return t('nav.overview')
    if (id === 'products') return t('nav.products')
    if (id === 'orders') return t('nav.orders')
    return t('nav.expenses')
  }
  const pages = navGroups
    .map((p) => ({ ...p, localizedLabel: getLabel(p.id) }))
    .filter((p) => !term || p.localizedLabel.toLowerCase().includes(term) || p.label.toLowerCase().includes(term))

  return (
    <div className="max-h-[60vh] overflow-y-auto">
      <MenuLabel>{t('shell.jumpModuleTitle')}</MenuLabel>
      {pages.length === 0 && <div className="px-2.5 py-3 text-body text-muted">{t('shell.noModuleMatches', { q })}</div>}
      {pages.map((p) => (
        <MenuItem
          key={p.id}
          icon={<p.icon className="size-4" />}
          onClick={() => {
            navigate(p.id)
            onPick()
          }}
          hint="↵"
        >
          {p.localizedLabel}
        </MenuItem>
      ))}
    </div>
  )
}

function GlobalSearch() {
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [mobile, setMobile] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (window.innerWidth < 768) setMobile(true)
        else input.current?.focus()
      }
      if (e.key === 'Escape') setOpen(false)
    }
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [])

  return (
    <>
      <div ref={ref} className="relative hidden w-full max-w-[380px] md:block">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={t('shell.searchPlaceholderShort')}
          aria-label={t('shell.jumpModuleTitle')}
          className="h-9 w-full rounded-control border border-line bg-bg/60 pr-12 pl-9 text-body text-fg transition focus:border-primary/60 focus:bg-bg focus:shadow-focus focus:outline-none"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-line bg-elevated px-1.5 py-px font-mono text-micro text-muted">⌘K</kbd>
        {open && (
          <div className="absolute top-full right-0 left-0 z-50 mt-2 animate-pop rounded-card border border-line bg-elevated p-1.5 shadow-pop">
            <SearchResults
              q={q}
              onPick={() => {
                setOpen(false)
                setQ('')
                input.current?.blur()
              }}
            />
          </div>
        )}
      </div>
      <IconButton label={t('shell.jumpModuleTitle')} className="md:hidden" onClick={() => setMobile(true)}>
        <Search className="size-[18px]" />
      </IconButton>
      <Modal open={mobile} onClose={() => setMobile(false)} title={t('shell.jumpModuleTitle')} size="md">
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('shell.searchPlaceholderMobile')}
          className="mb-3 h-11 w-full rounded-control border border-line bg-bg px-3.5 text-[15px] text-fg focus:border-primary/60 focus:shadow-focus focus:outline-none"
        />
        <SearchResults
          q={q}
          onPick={() => {
            setMobile(false)
            setQ('')
          }}
        />
      </Modal>
    </>
  )
}

/* ---------------- Topbar widgets ---------------- */
function BusinessBadge() {
  const { user } = useApp()
  const { t } = useTranslation()
  const name = user?.businessName || t('shell.businessFallback')
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'TM'

  return (
    <div className="flex h-9 items-center gap-2.5 px-1.5 pr-2">
      <span className="flex size-6 items-center justify-center rounded-[6px] bg-warning text-[10px] font-bold text-[#0D111B]">
        {initials}
      </span>
      <span className="hidden text-left sm:block">
        <span className="block max-w-[180px] truncate text-body leading-tight font-medium text-fg">{name}</span>
      </span>
    </div>
  )
}

function RangePicker() {
  const { range, setRange } = useApp()
  const { t } = useTranslation()
  const v1Ranges: RangeKey[] = ['Today', '7D', '30D']
  const rangeMeta: Record<RangeKey, { label: string; span: string; short: string }> = {
    Today: { label: t('ranges.todayLabel'), span: t('ranges.todaySpan'), short: t('ranges.todayShort') },
    '7D': { label: t('ranges.sevenDaysLabel'), span: t('ranges.sevenDaysSpan'), short: t('ranges.sevenDaysShort') },
    '30D': { label: t('ranges.thirtyDaysLabel'), span: t('ranges.thirtyDaysSpan'), short: t('ranges.thirtyDaysShort') },
  }
  return (
    <Popover
      align="right"
      width={248}
      trigger={({ open, toggle }) => (
        <button
          onClick={toggle}
          aria-expanded={open}
          className={cx('inline-flex h-9 items-center gap-2 rounded-full border border-white/12 px-3.5 text-body font-medium transition-all duration-150 hover:border-white/25 hover:bg-white/[0.08]', open ? 'bg-white/[0.08]' : 'bg-[#161B2E]')}
        >
          <CalendarDays className="size-4 text-subtle" />
          <span className="hidden font-medium text-fg lg:inline">{rangeMeta[range].label}</span>
          <span className="font-medium text-fg lg:hidden">{rangeMeta[range].short}</span>
        </button>
      )}
    >
      {(close) => (
        <>
          <MenuLabel>{t('shell.dateRangeTitle')}</MenuLabel>
          {v1Ranges.map((k) => (
            <button
              key={k}
              onClick={() => {
                setRange(k)
                close()
              }}
              className="flex w-full items-center gap-3 rounded-control px-2.5 py-2 text-left hover:bg-hover"
            >
              <span className="flex-1">
                <span className="block text-body text-fg">{rangeMeta[k].label}</span>
                <span className="block text-meta text-subtle">{rangeMeta[k].span}</span>
              </span>
              {k === range && <Check className="size-4 text-primary-hi" />}
            </button>
          ))}
        </>
      )}
    </Popover>
  )
}

function HelpMenu() {
  const { toast } = useApp()
  const { t } = useTranslation()
  const [shortcuts, setShortcuts] = useState(false)
  return (
    <>
      <Popover
        align="right"
        width={240}
        className="hidden sm:block"
        trigger={({ open, toggle }) => (
          <IconButton label="Help" active={open} onClick={toggle}>
            <CircleHelp className="size-[18px]" />
          </IconButton>
        )}
      >
        {(close) => (
          <>
            <MenuItem
              icon={<BookOpen className="size-4" />}
              onClick={() => (
                close(),
                toast({
                  title: t('shell.quickGuideToastTitle'),
                  body: t('shell.quickGuideToastBody'),
                  tone: 'info',
                })
              )}
            >
              {t('shell.quickGuideTitle')}
            </MenuItem>
            <MenuItem icon={<Keyboard className="size-4" />} hint="?" onClick={() => (close(), setShortcuts(true))}>
              {t('shell.keyboardShortcuts')}
            </MenuItem>
            <MenuItem
              icon={<LifeBuoy className="size-4" />}
              onClick={() => (
                close(),
                toast({ title: t('shell.supportToastTitle'), body: t('shell.supportToastBody') })
              )}
            >
              {t('shell.contactSupport')}
            </MenuItem>
          </>
        )}
      </Popover>
      <Modal
        open={shortcuts}
        onClose={() => setShortcuts(false)}
        title={t('shell.keyboardShortcuts')}
        description={t('shell.keyboardShortcutsDesc')}
        size="sm"
      >
        <div className="divide-y divide-line">
          {[
            [t('shell.shortcutSearch'), '⌘ K'],
            [t('shell.shortcutClose'), 'Esc'],
          ].map(([l, k]) => (
            <div key={l} className="flex items-center justify-between py-2.5 text-body">
              <span className="text-muted">{l}</span>
              <kbd className="rounded border border-line bg-elevated px-2 py-0.5 font-mono text-meta text-fg">{k}</kbd>
            </div>
          ))}
        </div>
      </Modal>
    </>
  )
}

function ProfileMenu() {
  const { user, logout, navigate } = useApp()
  const { t } = useTranslation()
  const displayName = user?.name || t('shell.sellerFallback')
  const displayEmail = user?.email || ''

  return (
    <Popover
      align="right"
      width={240}
      trigger={({ open, toggle }) => (
        <button onClick={toggle} aria-expanded={open} aria-label="Account menu" className={cx('flex items-center gap-2 rounded-full p-0.5 transition hover:ring-2 hover:ring-line', open && 'ring-2 ring-primary/50')}>
          <Avatar name={displayName} size={30} />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 px-2.5 py-2">
            <Avatar name={displayName} size={34} />
            <div className="min-w-0">
              <div className="truncate text-body font-medium text-fg">{displayName}</div>
              <div className="truncate text-meta text-muted">{displayEmail}</div>
            </div>
          </div>
          <MenuDivider />
          {user?.isAdmin && (
            <MenuItem
              icon={<Shield className="size-4 text-primary-hi" />}
              onClick={() => {
                close()
                navigate('admin')
              }}
            >
              {t('shell.adminConsole')}
            </MenuItem>
          )}
          <MenuItem
            icon={<LogOut className="size-4" />}
            danger
            onClick={() => {
              close()
              logout()
            }}
          >
            {t('shell.signOut')}
          </MenuItem>
        </>
      )}
    </Popover>
  )
}

function Topbar({ onMenu }: { onMenu: () => void }) {
  const { t } = useTranslation()
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-bg/85 px-3 backdrop-blur-xl sm:gap-3 sm:px-6">
      <IconButton label={t('shell.openNav')} className="lg:hidden" onClick={onMenu}>
        <Menu className="size-5" />
      </IconButton>
      <span className="sm:hidden">
        <Logo compact />
      </span>
      <span className="hidden sm:inline-flex lg:hidden">
        <Logo size="sm" />
      </span>
      <BusinessBadge />
      <span className="hidden h-5 w-px bg-line md:block" />
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <LanguageToggle size="sm" />
        <RangePicker />
        <HelpMenu />
        <span className="mx-0.5 hidden h-5 w-px bg-line sm:block" />
        <ProfileMenu />
      </div>
    </header>
  )
}

function MobileTabs() {
  const { route, navigate } = useApp()
  const { t } = useTranslation()
  const tabs: { id: Page; label: string; icon: typeof LayoutGrid }[] = [
    { id: 'overview', label: t('nav.overviewShort'), icon: LayoutGrid },
    { id: 'products', label: t('nav.productsShort'), icon: Package },
    { id: 'orders', label: t('nav.ordersShort'), icon: ShoppingBag },
    { id: 'expenses', label: t('nav.expensesShort'), icon: Wallet },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Mobile">
      {tabs.map((tab) => {
        const active = route === tab.id
        return (
          <button key={tab.id} onClick={() => navigate(tab.id)} className={cx('relative flex h-16 flex-col items-center justify-center gap-1 px-1 text-[10.5px] font-medium truncate', active ? 'text-fg' : 'text-subtle')}>
            {active && <span className="absolute top-0 h-[2px] w-8 rounded-full bg-primary" />}
            <tab.icon className={cx('size-5', active && 'text-primary-hi')} strokeWidth={1.75} />
            <span className="truncate max-w-full">{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy aria-label="Loading">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid grid-cols-2 gap-4 pt-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[118px] rounded-card" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Skeleton className="h-[340px] rounded-card xl:col-span-2" />
        <Skeleton className="h-[340px] rounded-card" />
      </div>
    </div>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const { route, systemSettings } = useApp()
  const { t } = useTranslation()
  const [drawer, setDrawer] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => setLoading(false), 120)
    return () => clearTimeout(timer)
  }, [route])

  return (
    <div className="relative flex min-h-screen bg-bg">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(48%_60%_at_62%_0%,rgba(117,103,248,.075),transparent_70%)]" />
      <div className="sticky top-0 z-30 hidden h-screen shrink-0 lg:block">
        <Sidebar rail />
      </div>
      {drawer && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal aria-label={t('shell.menuNav')}>
          <div className="absolute inset-0 animate-fade bg-[#05080F]/70" onClick={() => setDrawer(false)} />
          <div className="relative h-full w-fit animate-drawer-left shadow-pop">
            <Sidebar onNavigate={() => setDrawer(false)} />
            <button onClick={() => setDrawer(false)} className="absolute top-4 -right-12 flex size-9 items-center justify-center rounded-full border border-white/12 bg-[#161B2E] text-muted hover:text-fg" aria-label={t('shell.closeNav')}>
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {systemSettings.announcementEnabled && systemSettings.announcementText && (
          <div className="flex items-center justify-center gap-2 border-b border-primary/25 bg-primary/12 px-4 py-2 text-center text-meta text-fg">
            <Megaphone className="size-3.5 shrink-0 text-primary-hi" />
            <span>{systemSettings.announcementText}</span>
          </div>
        )}
        <Topbar onMenu={() => setDrawer(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-10 lg:px-8 lg:pt-8">
          {loading ? <PageSkeleton /> : <div className="animate-rise">{children}</div>}
        </main>
      </div>
      <MobileTabs />
    </div>
  )
}

export function PageHeader({ title, description, meta, actions }: { title: ReactNode; description?: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-7">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-fg sm:text-h1">{title}</h1>
          {meta}
        </div>
        {description && <p className="mt-1.5 max-w-2xl text-body text-muted sm:text-[14px]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
