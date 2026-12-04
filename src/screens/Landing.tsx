import { useState } from 'react'
import { Logo } from '../components/ui'
import { useApp } from '../store'

type HeroRangeKey = '7d' | '30d' | '90d'

interface WaterfallRow {
  label: string
  value: number
  type: 'gross' | 'cost'
  color: string
}

const HERO_DATASETS: Record<
  HeroRangeKey,
  {
    delivered: string
    returnRate: string
    gross: number
    rows: WaterfallRow[]
  }
> = {
  '7d': {
    delivered: '246',
    returnRate: '15.2%',
    gross: 312000,
    rows: [
      { label: 'Gross Delivered Revenue', value: 312000, type: 'gross', color: 'bg-tm-blue' },
      { label: 'COGS & Packaging', value: -131000, type: 'cost', color: 'bg-tm-subtle' },
      { label: 'Meta Ad Spend', value: -54500, type: 'cost', color: 'bg-tm-primary' },
      { label: 'Courier & COD Fees', value: -24200, type: 'cost', color: 'bg-tm-warning' },
      { label: 'Return Loss', value: -16800, type: 'cost', color: 'bg-tm-danger' },
      { label: 'Fixed Costs (Prorated)', value: -10500, type: 'cost', color: 'bg-tm-subtle' },
    ],
  },
  '30d': {
    delivered: '992',
    returnRate: '16.4%',
    gross: 1240000,
    rows: [
      { label: 'Gross Delivered Revenue', value: 1240000, type: 'gross', color: 'bg-tm-blue' },
      { label: 'COGS & Packaging', value: -520000, type: 'cost', color: 'bg-tm-subtle' },
      { label: 'Meta Ad Spend', value: -215000, type: 'cost', color: 'bg-tm-primary' },
      { label: 'Courier & COD Fees', value: -94500, type: 'cost', color: 'bg-tm-warning' },
      { label: 'Return Loss', value: -68200, type: 'cost', color: 'bg-tm-danger' },
      { label: 'Fixed Operational Costs', value: -45000, type: 'cost', color: 'bg-tm-subtle' },
    ],
  },
  '90d': {
    delivered: '2,894',
    returnRate: '17.1%',
    gross: 3685000,
    rows: [
      { label: 'Gross Delivered Revenue', value: 3685000, type: 'gross', color: 'bg-tm-blue' },
      { label: 'COGS & Packaging', value: -1548000, type: 'cost', color: 'bg-tm-subtle' },
      { label: 'Meta Ad Spend', value: -642000, type: 'cost', color: 'bg-tm-primary' },
      { label: 'Courier & COD Fees', value: -281500, type: 'cost', color: 'bg-tm-warning' },
      { label: 'Return Loss', value: -214000, type: 'cost', color: 'bg-tm-danger' },
      { label: 'Fixed Operational Costs', value: -135000, type: 'cost', color: 'bg-tm-subtle' },
    ],
  },
}

const FAQ_ITEMS = [
  {
    q: 'Do I need Meta Ads API approval to track my ad spend?',
    a: "No. You don't have to connect your Facebook Business Manager or wait for Meta API permissions. Simply log your daily BDT ad spend (including card/dollar exchange rates) in 30 seconds inside the Expenses tab, and it immediately updates your True Margin Waterfall.",
  },
  {
    q: 'Is my Steadfast, Pathao, or RedX API key safe?',
    a: 'Yes. Your courier credentials are stored strictly server-side, scoped only to your account, and never exposed back to the browser. We only query order delivery statuses and listen for webhook status updates—we never modify or book parcels without your action.',
  },
  {
    q: "What if I don't have courier API keys yet?",
    a: 'No problem at all. You can export your parcel report CSV directly from Steadfast, Pathao, or RedX and upload it to TrueMarginHub in one click. Our parser automatically deduplicates order IDs and updates statuses whenever you re-upload.',
  },
  {
    q: 'How is Return Loss calculated?',
    a: "Returned orders are excluded from Gross Delivered Revenue (so your top line isn't inflated), while the actual courier/return delivery fees charged on those returned parcels are summed separately as Return Loss and deducted straight from your net profit.",
  },
  {
    q: 'Can I export my P&L and SKU profitability reports?',
    a: 'Yes. You always own your business data—your reconciled orders, COGS snapshots, and SKU profit summaries stay cleanly structured so you can review monthly performance with your partners or accountant anytime.',
  },
]

const NAV_LINKS = [
  { id: 'problem', label: 'Problem' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'features', label: 'Features' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faq', label: 'FAQ' },
] as const

const CALC_DEFAULTS = {
  orders: 500,
  price: 1250,
  cogs: 580,
  returnRate: 18,
  adSpend: 95000,
  deliveryFee: 110,
}

function formatBDT(amount: number, showSign = false) {
  const isNegative = amount < 0
  const absVal = Math.round(Math.abs(amount))
  const formatted = absVal.toLocaleString('en-IN')
  if (isNegative) return `-৳${formatted}`
  if (showSign && absVal > 0) return `+৳${formatted}`
  return `৳${formatted}`
}

function CheckIcon() {
  return (
    <svg className="h-5 w-5 shrink-0 text-tm-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  )
}

export function Landing() {
  const { navigate, systemSettings } = useApp()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [heroRange, setHeroRange] = useState<HeroRangeKey>('30d')
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null)

  // Live True Margin Calculator state
  const [orders, setOrders] = useState(CALC_DEFAULTS.orders)
  const [price, setPrice] = useState(CALC_DEFAULTS.price)
  const [cogs, setCogs] = useState(CALC_DEFAULTS.cogs)
  const [returnRate, setReturnRate] = useState(CALC_DEFAULTS.returnRate)
  const [adSpend, setAdSpend] = useState(CALC_DEFAULTS.adSpend)
  const [deliveryFee, setDeliveryFee] = useState(CALC_DEFAULTS.deliveryFee)

  const goToAuth = (mode: 'signin' | 'signup') => {
    setMobileMenuOpen(false)
    navigate('login', mode === 'signup' ? 'mode=signup' : undefined)
  }

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  // Hero waterfall calculations
  const heroData = HERO_DATASETS[heroRange]
  const heroNetProfit = heroData.rows.reduce((sum, r) => sum + r.value, 0)
  const heroMarginPct = ((heroNetProfit / heroData.gross) * 100).toFixed(1)

  // Live Margin Calculator calculations
  const safeOrders = Math.max(1, orders || 0)
  const safePrice = Math.max(0, price || 0)
  const safeCogs = Math.max(0, cogs || 0)
  const safeReturnRate = Math.min(100, Math.max(0, returnRate || 0))
  const safeAdSpend = Math.max(0, adSpend || 0)
  const safeDeliveryFee = Math.max(0, deliveryFee || 0)

  const returnedOrders = Math.round(safeOrders * (safeReturnRate / 100))
  const deliveredOrders = Math.max(0, safeOrders - returnedOrders)
  const grossRevenue = deliveredOrders * safePrice
  const totalCogs = deliveredOrders * safeCogs
  const codFeePct = Number.isFinite(systemSettings.defaultCodFeePct) ? systemSettings.defaultCodFeePct : 1
  const codFee = Math.round(grossRevenue * (codFeePct / 100))
  const courierFees = deliveredOrders * safeDeliveryFee + codFee
  const returnLoss = returnedOrders * safeDeliveryFee
  const totalCosts = totalCogs + safeAdSpend + courierFees + returnLoss
  const netProfit = grossRevenue - totalCosts
  const marginPct = grossRevenue > 0 ? (netProfit / grossRevenue) * 100 : 0
  const denom = Math.max(grossRevenue, totalCosts, 1)

  const healthTone =
    netProfit < 0
      ? {
          text: 'text-tm-danger',
          badge: 'bg-tm-danger/15 text-tm-danger',
          label: 'Losing Cash',
        }
      : marginPct < 12
        ? {
            text: 'text-tm-warning',
            badge: 'bg-tm-warning/15 text-tm-warning',
            label: 'Thin Margin',
          }
        : {
            text: 'text-tm-success',
            badge: 'bg-tm-success/15 text-tm-success',
            label: 'Healthy Margin',
          }

  const resetCalculator = () => {
    setOrders(CALC_DEFAULTS.orders)
    setPrice(CALC_DEFAULTS.price)
    setCogs(CALC_DEFAULTS.cogs)
    setReturnRate(CALC_DEFAULTS.returnRate)
    setAdSpend(CALC_DEFAULTS.adSpend)
    setDeliveryFee(CALC_DEFAULTS.deliveryFee)
  }

  return (
    <div className="min-h-screen bg-tm-bg text-tm-text font-sans antialiased selection:bg-tm-primary/30 selection:text-tm-text overflow-x-hidden">
      {/* Ambient Top Background Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(ellipse_65%_50%_at_50%_-10%,rgba(117,103,248,0.18),transparent_70%)]" />

      {systemSettings.announcementEnabled && systemSettings.announcementText && (
        <div className="border-b border-tm-primary/30 bg-tm-primary/15 px-4 py-2 text-center text-xs font-medium text-tm-text">
          {systemSettings.announcementText}
        </div>
      )}

      {/* ==================== 1. STICKY NAVBAR ==================== */}
      <header className="sticky top-0 z-40 border-b border-tm-border/80 bg-tm-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center text-left rounded-lg focus:outline-none"
          >
            <Logo size="md" showSubtitle />
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-tm-muted">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  scrollToSection(link.id)
                }}
                className="hover:text-tm-text transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Auth / CTA Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={() => goToAuth('signin')}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-tm-muted hover:text-tm-text hover:bg-tm-elevated/60 transition-colors"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => goToAuth('signup')}
              className="rounded-lg bg-tm-primary px-4 py-2 text-sm font-semibold text-white shadow-[0_0_40px_-12px_rgba(117,103,248,0.35)] hover:bg-tm-primary/90 transition-all"
            >
              Start Free Beta
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="md:hidden rounded-lg border border-tm-border bg-tm-card p-2 text-tm-muted hover:text-tm-text"
          >
            {mobileMenuOpen ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-tm-border bg-tm-surface px-4 pb-5 pt-3">
            <nav className="flex flex-col space-y-2 text-sm font-medium text-tm-muted">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  className="rounded-lg px-3 py-2 text-left hover:bg-tm-card hover:text-tm-text"
                >
                  {link.label}
                </button>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-tm-border pt-4">
              <button
                type="button"
                onClick={() => goToAuth('signin')}
                className="w-full rounded-lg border border-tm-border bg-tm-card py-2.5 text-sm font-medium text-tm-text"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => goToAuth('signup')}
                className="w-full rounded-lg bg-tm-primary py-2.5 text-sm font-semibold text-white"
              >
                Start Free Beta
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ==================== 2. HERO SECTION ==================== */}
        <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-24 lg:pt-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
              {/* Left Copy Column */}
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-tm-primary/30 bg-tm-primary/10 px-3.5 py-1.5 text-xs font-medium text-tm-primary mb-6">
                  <span className="h-1.5 w-1.5 rounded-full bg-tm-success animate-pulse" />
                  Built for Bangladeshi F-Commerce &amp; E-Commerce Sellers
                </div>

                <h1 className="text-4xl font-extrabold tracking-tight text-tm-text sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                  Revenue is Vanity.
                  <br />
                  <span className="bg-gradient-to-r from-tm-text via-tm-blue to-tm-primary bg-clip-text text-transparent">
                    Know Your True Net Margin Every Day.
                  </span>
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-tm-muted sm:text-lg">
                  Stop losing money to hidden COD fees, return losses, and unallocated Meta ad spend. Sync{' '}
                  <strong className="text-tm-text font-medium">Steadfast, Pathao, RedX &amp; Paperfly</strong> in minutes and see your real net profit in BDT.
                </p>

                {/* Hero CTAs */}
                <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => goToAuth('signup')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-tm-primary px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_40px_-12px_rgba(117,103,248,0.35)] hover:bg-tm-primary/90 transition-all"
                  >
                    Start Free Beta
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('calculator')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-tm-border bg-tm-card px-6 py-3.5 text-sm font-semibold text-tm-text hover:bg-tm-elevated transition-colors"
                  >
                    <svg className="h-4 w-4 text-tm-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                      />
                    </svg>
                    Try Live Margin Calculator
                  </button>
                </div>

                {/* Trust Strip: Supported Couriers */}
                <div className="mt-10 border-t border-tm-border/70 pt-6">
                  <p className="text-xs font-medium uppercase tracking-wider text-tm-subtle mb-3">
                    Direct API Sync &amp; 1-Click CSV Import Ready
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-tm-border bg-tm-surface px-3 py-1.5 text-xs font-semibold text-tm-text">
                      <span className="h-2 w-2 rounded-full bg-tm-success" /> Steadfast
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-tm-border bg-tm-surface px-3 py-1.5 text-xs font-semibold text-tm-text">
                      <span className="h-2 w-2 rounded-full bg-tm-danger" /> Pathao
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-tm-border bg-tm-surface px-3 py-1.5 text-xs font-semibold text-tm-text">
                      <span className="h-2 w-2 rounded-full bg-tm-warning" /> RedX
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-tm-border bg-tm-surface px-3 py-1.5 text-xs font-semibold text-tm-text">
                      <span className="h-2 w-2 rounded-full bg-tm-blue" /> Paperfly
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-tm-border/60 bg-tm-card/60 px-3 py-1.5 text-xs font-medium text-tm-muted">
                      + CSV Upload
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Interactive Visual: TrueMargin™ Profit Waterfall Card */}
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-tm-border bg-tm-card p-5 sm:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.35)] relative overflow-hidden">
                  {/* Subtle Top Accent Line */}
                  <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-tm-primary/70 to-transparent" />

                  {/* Card Header with Working Date Range Tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-tm-border pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-tm-text">TrueMargin™ Profit Waterfall</span>
                        <span className="rounded-md bg-tm-success/15 px-2 py-0.5 font-mono text-[11px] font-medium text-tm-success">
                          Live P&amp;L
                        </span>
                      </div>
                      <p className="text-xs text-tm-subtle mt-0.5">All synced couriers · Auto-reconciled in BDT (৳)</p>
                    </div>

                    {/* Date Range Switcher */}
                    <div className="inline-flex rounded-lg border border-tm-border bg-tm-surface p-1 text-xs font-medium" role="tablist" aria-label="Date range">
                      {(['7d', '30d', '90d'] as const).map((key) => {
                        const active = heroRange === key
                        return (
                          <button
                            key={key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setHeroRange(key)}
                            className={
                              active
                                ? 'rounded-md px-2.5 py-1 bg-tm-primary text-white transition-colors'
                                : 'rounded-md px-2.5 py-1 text-tm-muted hover:text-tm-text transition-colors'
                            }
                          >
                            {key.toUpperCase()}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Top Summary KPIs */}
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-tm-border/80 bg-tm-surface/80 p-3">
                      <p className="text-[11px] text-tm-muted">Delivered Orders</p>
                      <p className="mt-1 font-mono text-base sm:text-lg font-bold text-tm-text tabular-nums">
                        {heroData.delivered}
                      </p>
                    </div>
                    <div className="rounded-xl border border-tm-border/80 bg-tm-surface/80 p-3">
                      <p className="text-[11px] text-tm-muted">Return Rate</p>
                      <p className="mt-1 font-mono text-base sm:text-lg font-bold text-tm-warning tabular-nums">
                        {heroData.returnRate}
                      </p>
                    </div>
                    <div className="rounded-xl border border-tm-success/30 bg-tm-success/10 p-3">
                      <p className="text-[11px] text-tm-success">Net Margin</p>
                      <p className="mt-1 font-mono text-base sm:text-lg font-bold text-tm-success tabular-nums">
                        {heroMarginPct}%
                      </p>
                    </div>
                  </div>

                  {/* Waterfall Breakdown Rows */}
                  <div className="mt-5 space-y-3">
                    {heroData.rows.map((row) => {
                      const pct = Math.max(4, Math.round((Math.abs(row.value) / heroData.gross) * 100))
                      const textColor =
                        row.type === 'gross'
                          ? 'text-tm-text font-semibold'
                          : row.label.includes('Return')
                            ? 'text-tm-danger'
                            : 'text-tm-muted'
                      return (
                        <div key={row.label}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-tm-muted">{row.label}</span>
                            <span className={`font-mono tabular-nums ${textColor}`}>{formatBDT(row.value)}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-tm-surface overflow-hidden">
                            <div
                              className={`h-full rounded-full ${row.color} transition-all duration-500`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Bottom True Net Profit Highlight */}
                  <div className="mt-5 flex items-center justify-between rounded-xl border border-tm-success/35 bg-gradient-to-r from-tm-success/15 via-tm-success/5 to-transparent p-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-tm-success">True Net Profit</p>
                      <p className="text-[11px] text-tm-muted mt-0.5">Cash actually left in your business</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-2xl sm:text-3xl font-bold text-tm-success tabular-nums">
                        {formatBDT(heroNetProfit)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 3. THE PROBLEM SECTION ==================== */}
        <section id="problem" className="border-t border-tm-border/60 bg-tm-surface/50 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-tm-danger">
                The F-Commerce Profit Trap
              </span>
              <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-tm-text sm:text-4xl">
                Why ৳10 Lakh in Sales Often Leaves You Broke
              </h2>
              <p className="mt-3 text-base text-tm-muted">
                Courier dashboards show delivered COD. Meta Ads Manager shows ROAS. Neither tells you how much profit actually hit your bank account.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Pain Card 1 */}
              <div className="rounded-2xl border border-tm-border bg-tm-card p-6 hover:border-tm-danger/50 transition-colors">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-tm-danger/15 text-tm-danger">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z"
                    />
                  </svg>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-tm-text">Hidden Return Bleeding</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-tm-muted">
                  On 15–25% COD returns, you don&apos;t just lose the sale—you pay forward &amp; return delivery charges, lose packaging material, and burn the ad spend that acquired that customer.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-tm-danger/10 px-2.5 py-1 font-mono text-xs text-tm-danger">
                  Avg. ৳140–৳220 lost per return
                </div>
              </div>

              {/* Pain Card 2 */}
              <div className="rounded-2xl border border-tm-border bg-tm-card p-6 hover:border-tm-warning/50 transition-colors">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-tm-warning/15 text-tm-warning">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-tm-text">Broken Excel Sheets</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-tm-muted">
                  Manually downloading Steadfast, Pathao, and RedX CSVs every week and trying to match them against daily dollar ad spend breaks down as soon as you cross 20 orders a day.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-tm-warning/10 px-2.5 py-1 font-mono text-xs text-tm-warning">
                  5–8 hrs/week wasted reconciling
                </div>
              </div>

              {/* Pain Card 3 */}
              <div className="rounded-2xl border border-tm-border bg-tm-card p-6 hover:border-tm-primary/50 transition-colors">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-tm-primary/15 text-tm-primary">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
                  </svg>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-tm-text">Profitable Ads, Unprofitable SKUs</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-tm-muted">
                  A product showing 4.5x ROAS in Facebook Ads Manager can still be losing ৳80 per order once you factor in its 28% return rate, COD fee, and packaging cost.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-tm-primary/10 px-2.5 py-1 font-mono text-xs text-tm-primary">
                  Scaling losers drains cash fast
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 4. INTERACTIVE TRUE MARGIN CALCULATOR ==================== */}
        <section id="calculator" className="border-t border-tm-border/60 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-tm-blue">
                  Interactive Simulator
                </span>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-tm-text sm:text-4xl">
                  Calculate Your True Monthly Net Margin
                </h2>
                <p className="mt-2.5 text-base text-tm-muted">
                  Slide your store numbers below to see how COD fees, return rates, and Meta ad spend silently eat into your net profit.
                </p>
              </div>
              <button
                type="button"
                onClick={resetCalculator}
                className="self-start sm:self-auto rounded-lg border border-tm-border bg-tm-card px-3.5 py-2 text-xs font-medium text-tm-muted hover:text-tm-text hover:bg-tm-elevated transition-colors"
              >
                Reset Defaults
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column: Sliders & Inputs */}
              <div className="lg:col-span-7 rounded-2xl border border-tm-border bg-tm-card p-6 sm:p-7 space-y-6">
                {/* Input 1: Monthly Orders */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="calcOrders" className="text-sm font-medium text-tm-text">
                      Monthly Total Orders
                    </label>
                    <div className="flex items-center rounded-lg border border-tm-border bg-tm-surface px-2.5 py-1">
                      <input
                        id="calcOrdersNum"
                        type="number"
                        min={10}
                        max={10000}
                        value={orders}
                        onChange={(e) => setOrders(Number(e.target.value))}
                        className="w-20 bg-transparent text-right font-mono text-sm font-semibold text-tm-text focus:outline-none tabular-nums"
                      />
                      <span className="ml-1 text-xs text-tm-subtle">orders</span>
                    </div>
                  </div>
                  <input
                    id="calcOrders"
                    type="range"
                    min={50}
                    max={5000}
                    step={10}
                    value={orders}
                    onChange={(e) => setOrders(Number(e.target.value))}
                    className="landing-range w-full"
                  />
                </div>

                {/* Input 2: Avg Selling Price */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="calcPrice" className="text-sm font-medium text-tm-text">
                      Avg. Selling Price (COD)
                    </label>
                    <div className="flex items-center rounded-lg border border-tm-border bg-tm-surface px-2.5 py-1">
                      <span className="mr-1 font-mono text-xs text-tm-subtle">৳</span>
                      <input
                        id="calcPriceNum"
                        type="number"
                        min={100}
                        max={20000}
                        value={price}
                        onChange={(e) => setPrice(Number(e.target.value))}
                        className="w-20 bg-transparent text-right font-mono text-sm font-semibold text-tm-text focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                  <input
                    id="calcPrice"
                    type="range"
                    min={250}
                    max={6000}
                    step={50}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="landing-range w-full"
                  />
                </div>

                {/* Input 3: COGS + Packaging */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="calcCogs" className="text-sm font-medium text-tm-text">
                      COGS + Packaging per Unit
                    </label>
                    <div className="flex items-center rounded-lg border border-tm-border bg-tm-surface px-2.5 py-1">
                      <span className="mr-1 font-mono text-xs text-tm-subtle">৳</span>
                      <input
                        id="calcCogsNum"
                        type="number"
                        min={50}
                        max={15000}
                        value={cogs}
                        onChange={(e) => setCogs(Number(e.target.value))}
                        className="w-20 bg-transparent text-right font-mono text-sm font-semibold text-tm-text focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                  <input
                    id="calcCogs"
                    type="range"
                    min={100}
                    max={4000}
                    step={10}
                    value={cogs}
                    onChange={(e) => setCogs(Number(e.target.value))}
                    className="landing-range w-full"
                  />
                </div>

                {/* Input 4: Return Rate % */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="calcReturnRate" className="text-sm font-medium text-tm-text">
                      COD Return Rate
                    </label>
                    <div className="flex items-center rounded-lg border border-tm-danger/40 bg-tm-danger/10 px-2.5 py-1">
                      <input
                        id="calcReturnRateNum"
                        type="number"
                        min={0}
                        max={60}
                        value={returnRate}
                        onChange={(e) => setReturnRate(Number(e.target.value))}
                        className="w-12 bg-transparent text-right font-mono text-sm font-semibold text-tm-danger focus:outline-none tabular-nums"
                      />
                      <span className="ml-0.5 font-mono text-xs text-tm-danger">%</span>
                    </div>
                  </div>
                  <input
                    id="calcReturnRate"
                    type="range"
                    min={0}
                    max={50}
                    step={1}
                    value={returnRate}
                    onChange={(e) => setReturnRate(Number(e.target.value))}
                    className="landing-range w-full"
                  />
                </div>

                {/* Input 5: Monthly Meta Ad Spend */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="calcAdSpend" className="text-sm font-medium text-tm-text">
                      Monthly Meta Ad Spend
                    </label>
                    <div className="flex items-center rounded-lg border border-tm-border bg-tm-surface px-2.5 py-1">
                      <span className="mr-1 font-mono text-xs text-tm-subtle">৳</span>
                      <input
                        id="calcAdSpendNum"
                        type="number"
                        min={0}
                        max={2000000}
                        value={adSpend}
                        onChange={(e) => setAdSpend(Number(e.target.value))}
                        className="w-24 bg-transparent text-right font-mono text-sm font-semibold text-tm-text focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                  <input
                    id="calcAdSpend"
                    type="range"
                    min={0}
                    max={500000}
                    step={5000}
                    value={adSpend}
                    onChange={(e) => setAdSpend(Number(e.target.value))}
                    className="landing-range w-full"
                  />
                </div>

                {/* Input 6: Avg Delivery Fee */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="calcDelivery" className="text-sm font-medium text-tm-text">
                      Avg. Delivery Fee (Dhaka / Outside mix)
                    </label>
                    <div className="flex items-center rounded-lg border border-tm-border bg-tm-surface px-2.5 py-1">
                      <span className="mr-1 font-mono text-xs text-tm-subtle">৳</span>
                      <input
                        id="calcDeliveryNum"
                        type="number"
                        min={40}
                        max={300}
                        value={deliveryFee}
                        onChange={(e) => setDeliveryFee(Number(e.target.value))}
                        className="w-16 bg-transparent text-right font-mono text-sm font-semibold text-tm-text focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                  <input
                    id="calcDelivery"
                    type="range"
                    min={60}
                    max={200}
                    step={5}
                    value={deliveryFee}
                    onChange={(e) => setDeliveryFee(Number(e.target.value))}
                    className="landing-range w-full"
                  />
                </div>
              </div>

              {/* Right Column: Live Output Panel */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-tm-border bg-tm-elevated/70 p-6 sm:p-7 shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
                <div>
                  <div className="flex items-center justify-between border-b border-tm-border pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-tm-muted">Live P&amp;L Estimate</p>
                      <p className="mt-0.5 font-mono text-xs text-tm-subtle">
                        {deliveredOrders.toLocaleString('en-IN')} delivered · {returnedOrders.toLocaleString('en-IN')} returned
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${healthTone.badge}`}>
                      {healthTone.label}
                    </span>
                  </div>

                  {/* Primary Metric: True Net Profit */}
                  <div className="mt-6">
                    <p className="text-xs font-medium text-tm-muted">True Monthly Net Profit</p>
                    <div className="mt-1 flex items-baseline gap-3">
                      <span className={`font-mono text-3xl sm:text-4xl font-bold tabular-nums ${healthTone.text}`}>
                        {formatBDT(netProfit)}
                      </span>
                      <span className={`font-mono text-sm font-semibold tabular-nums ${healthTone.text}`}>
                        ({marginPct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>

                  {/* Visual Stacked Bar Breakdown */}
                  <div className="mt-5">
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-tm-surface">
                      <div
                        className="bg-tm-blue transition-all duration-300"
                        style={{ width: `${(totalCogs / denom) * 100}%` }}
                        title="COGS & Packaging"
                      />
                      <div
                        className="bg-tm-primary transition-all duration-300"
                        style={{ width: `${(safeAdSpend / denom) * 100}%` }}
                        title="Meta Ad Spend"
                      />
                      <div
                        className="bg-tm-warning transition-all duration-300"
                        style={{ width: `${(courierFees / denom) * 100}%` }}
                        title="Courier & COD Fees"
                      />
                      <div
                        className="bg-tm-danger transition-all duration-300"
                        style={{ width: `${(returnLoss / denom) * 100}%` }}
                        title="Return Loss"
                      />
                      <div
                        className="bg-tm-success transition-all duration-300"
                        style={{ width: `${Math.max(0, netProfit / denom) * 100}%` }}
                        title="True Net Profit"
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-tm-muted">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-tm-blue" />
                        COGS
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-tm-primary" />
                        Ads
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-tm-warning" />
                        Courier/COD
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-tm-danger" />
                        Returns
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-tm-success" />
                        Profit
                      </span>
                    </div>
                  </div>

                  {/* Detailed Breakdown Table */}
                  <div className="mt-6 space-y-3 border-t border-tm-border pt-5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-tm-muted">Gross Delivered Revenue</span>
                      <span className="font-mono font-semibold text-tm-text tabular-nums">{formatBDT(grossRevenue)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-tm-muted">COGS &amp; Packaging (Delivered)</span>
                      <span className="font-mono text-tm-text tabular-nums">{formatBDT(-totalCogs)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-tm-muted">Meta Ad Spend</span>
                      <span className="font-mono text-tm-text tabular-nums">{formatBDT(-safeAdSpend)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-tm-muted">Courier &amp; {codFeePct}% COD Fees</span>
                      <span className="font-mono text-tm-warning tabular-nums">{formatBDT(-courierFees)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-tm-danger/30 bg-tm-danger/10 px-3 py-2">
                      <span className="font-medium text-tm-danger">Total Return Loss (Shipping)</span>
                      <span className="font-mono font-semibold text-tm-danger tabular-nums">{formatBDT(-returnLoss)}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-tm-border pt-3">
                      <span className="font-medium text-tm-muted">Total Deducted Costs</span>
                      <span className="font-mono font-semibold text-tm-text tabular-nums">{formatBDT(totalCosts)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-tm-border">
                  <button
                    type="button"
                    onClick={() => goToAuth('signup')}
                    className="w-full rounded-xl bg-tm-primary py-3 text-sm font-semibold text-white shadow-[0_0_40px_-12px_rgba(117,103,248,0.35)] hover:bg-tm-primary/90 transition-all"
                  >
                    Track Your Real Numbers Free →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 5. CORE V1 FEATURES (BENTO GRID) ==================== */}
        <section id="features" className="border-t border-tm-border/60 bg-tm-surface/50 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-tm-primary">
                Focused V1 Operating System
              </span>
              <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-tm-text sm:text-4xl">
                Everything You Need to Protect Your Margin. Zero Bloat.
              </h2>
              <p className="mt-3 text-base text-tm-muted">
                We stripped away bloated CRMs and gimmicks to build one razor-sharp engine for Bangladeshi COD reconciliation and net profit tracking.
              </p>
            </div>

            {/* Bento Grid */}
            <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-6">
              {/* Feature 1 */}
              <div className="md:col-span-3 rounded-2xl border border-tm-border bg-tm-card p-6 flex flex-col justify-between">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tm-primary/15 text-tm-primary">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-xl font-semibold text-tm-text">True Margin™ Waterfall</h3>
                  <p className="mt-2 text-sm leading-relaxed text-tm-muted">
                    Automatic daily, 7-day, and 30-day P&amp;L waterfall from Gross Delivered COD down to real Net Profit—after COGS, Packaging, Ad Spend, Courier/COD fees, and Return Loss.
                  </p>
                </div>
                <div className="mt-6 rounded-xl border border-tm-border bg-tm-surface p-3.5 font-mono text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-tm-muted">Gross COD</span>
                    <span className="text-tm-text">৳4,85,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tm-muted">All Deductions</span>
                    <span className="text-tm-danger">-৳3,62,400</span>
                  </div>
                  <div className="flex justify-between border-t border-tm-border pt-2 font-semibold">
                    <span className="text-tm-success">Net Profit (25.3%)</span>
                    <span className="text-tm-success">৳1,22,600</span>
                  </div>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="md:col-span-3 rounded-2xl border border-tm-border bg-tm-card p-6 flex flex-col justify-between">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tm-blue/15 text-tm-blue">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-xl font-semibold text-tm-text">4-Courier Auto Sync + 1-Click CSV</h3>
                  <p className="mt-2 text-sm leading-relaxed text-tm-muted">
                    Connect Steadfast, Pathao, RedX, and Paperfly via direct API &amp; Webhooks for real-time Delivered/Returned updates—or drop in courier export CSVs with automatic duplicate protection.
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-tm-border bg-tm-surface px-3 py-2.5 text-xs">
                    <span className="font-semibold text-tm-text">Steadfast</span>
                    <span className="font-mono text-[11px] text-tm-success">API + Webhook</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-tm-border bg-tm-surface px-3 py-2.5 text-xs">
                    <span className="font-semibold text-tm-text">Pathao</span>
                    <span className="font-mono text-[11px] text-tm-success">API + Webhook</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-tm-border bg-tm-surface px-3 py-2.5 text-xs">
                    <span className="font-semibold text-tm-text">RedX</span>
                    <span className="font-mono text-[11px] text-tm-success">API + Webhook</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-tm-border bg-tm-surface px-3 py-2.5 text-xs">
                    <span className="font-semibold text-tm-text">Paperfly</span>
                    <span className="font-mono text-[11px] text-tm-success">API + CSV</span>
                  </div>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="md:col-span-4 rounded-2xl border border-tm-border bg-tm-card p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tm-success/15 text-tm-success">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <span className="rounded-md border border-tm-border bg-tm-surface px-2.5 py-1 font-mono text-[11px] text-tm-muted">
                    SKU Profitability
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-semibold text-tm-text">SKU-Wise Profit &amp; Loss Table</h3>
                <p className="mt-2 text-sm leading-relaxed text-tm-muted">
                  Instantly spot which products generate cash and which SKUs secretly bleed money due to high return rates.
                </p>
                <div className="mt-5 overflow-x-auto rounded-xl border border-tm-border bg-tm-surface">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-tm-border text-[11px] uppercase text-tm-subtle">
                      <tr>
                        <th className="px-3.5 py-2.5 font-medium">SKU / Product</th>
                        <th className="px-3.5 py-2.5 font-medium text-right">Delivered</th>
                        <th className="px-3.5 py-2.5 font-medium text-right">Return %</th>
                        <th className="px-3.5 py-2.5 font-medium text-right">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-tm-border/60 font-mono tabular-nums">
                      <tr>
                        <td className="px-3.5 py-2.5 font-sans font-medium text-tm-text">Premium Panjabi (PNJ-04)</td>
                        <td className="px-3.5 py-2.5 text-right text-tm-muted">248</td>
                        <td className="px-3.5 py-2.5 text-right text-tm-success">9.8%</td>
                        <td className="px-3.5 py-2.5 text-right font-semibold text-tm-success">+৳1,42,800</td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-sans font-medium text-tm-text">Smart Watch Ultra (SW-09)</td>
                        <td className="px-3.5 py-2.5 text-right text-tm-muted">164</td>
                        <td className="px-3.5 py-2.5 text-right text-tm-danger">31.5%</td>
                        <td className="px-3.5 py-2.5 text-right font-semibold text-tm-danger">-৳18,450</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Feature 4 & 5 Stacked */}
              <div className="md:col-span-2 flex flex-col gap-5">
                <div className="flex-1 rounded-2xl border border-tm-border bg-tm-card p-6">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tm-warning/15 text-tm-warning">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-tm-text">Ad Spend &amp; Expense Logger</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-tm-muted">
                    Log daily Meta ad spend and fixed office/salary costs in 30 seconds—no Meta API approval headaches.
                  </p>
                </div>

                <div className="flex-1 rounded-2xl border border-tm-border bg-tm-card p-6">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tm-primary/15 text-tm-primary">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-tm-text">Historical COGS Snapshot</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-tm-muted">
                    Supplier raised fabric or buying prices? Updating product COGS never corrupts last month&apos;s profit history.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 6. HOW IT WORKS (3-STEP FLOW) ==================== */}
        <section className="border-t border-tm-border/60 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-tm-success">
                5-Minute Onboarding
              </span>
              <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-tm-text sm:text-4xl">
                From Raw Courier Data to True Profit in 3 Steps
              </h2>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3 relative">
              <div className="hidden md:block absolute top-8 left-[16%] right-[16%] h-px bg-gradient-to-r from-tm-border via-tm-primary/50 to-tm-border" />

              <div className="relative rounded-2xl border border-tm-border bg-tm-card p-6 text-center md:text-left">
                <div className="mx-auto md:mx-0 flex h-12 w-12 items-center justify-center rounded-xl border border-tm-primary/40 bg-tm-surface font-mono text-base font-bold text-tm-primary">
                  01
                </div>
                <h3 className="mt-5 text-lg font-semibold text-tm-text">Add Products &amp; COGS</h3>
                <p className="mt-2 text-sm leading-relaxed text-tm-muted">
                  Enter your SKU, selling price, supplier buying cost (COGS), and packaging cost once.
                </p>
              </div>

              <div className="relative rounded-2xl border border-tm-border bg-tm-card p-6 text-center md:text-left">
                <div className="mx-auto md:mx-0 flex h-12 w-12 items-center justify-center rounded-xl border border-tm-blue/40 bg-tm-surface font-mono text-base font-bold text-tm-blue">
                  02
                </div>
                <h3 className="mt-5 text-lg font-semibold text-tm-text">Connect Couriers or Upload CSV</h3>
                <p className="mt-2 text-sm leading-relaxed text-tm-muted">
                  Link Steadfast, Pathao, RedX, or Paperfly API keys—or upload your courier CSV export in one click.
                </p>
              </div>

              <div className="relative rounded-2xl border border-tm-border bg-tm-card p-6 text-center md:text-left">
                <div className="mx-auto md:mx-0 flex h-12 w-12 items-center justify-center rounded-xl border border-tm-success/40 bg-tm-surface font-mono text-base font-bold text-tm-success">
                  03
                </div>
                <h3 className="mt-5 text-lg font-semibold text-tm-text">Log Ad Spend &amp; View True Profit</h3>
                <p className="mt-2 text-sm leading-relaxed text-tm-muted">
                  Enter your daily Meta ad spend and instantly inspect your True Margin Waterfall &amp; SKU-wise P&amp;L.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 7. PRICING SECTION ==================== */}
        <section id="pricing" className="border-t border-tm-border/60 bg-tm-surface/50 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-tm-primary">
                Transparent BDT Pricing
              </span>
              <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-tm-text sm:text-4xl">
                Costs Less Than 10 Returned Parcels a Month
              </h2>
              <p className="mt-3 text-base text-tm-muted">
                Start free during beta. No credit card required. Pay locally via bKash, Nagad, or Bank Transfer when you upgrade.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3 items-stretch">
              {/* Tier 1: Beta Starter */}
              <div className="flex flex-col justify-between rounded-2xl border border-tm-border bg-tm-card p-7">
                <div>
                  <h3 className="text-lg font-semibold text-tm-text">Beta Starter</h3>
                  <p className="mt-1 text-sm text-tm-muted">For early sellers ditching Excel sheets.</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="font-mono text-4xl font-bold text-tm-text">৳0</span>
                    <span className="text-sm text-tm-subtle">/ month</span>
                  </div>

                  <ul className="mt-7 space-y-3 text-sm text-tm-muted">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Up to 300 orders / month
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      1-Click Courier CSV Import
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      True Margin™ Profit Waterfall
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      SKU-Wise Profit &amp; Loss Table
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => goToAuth('signup')}
                  className="mt-8 w-full rounded-xl border border-tm-border bg-tm-elevated py-3 text-sm font-semibold text-tm-text hover:bg-tm-border transition-colors"
                >
                  Start Free Beta
                </button>
              </div>

              {/* Tier 2: Growth */}
              <div className="relative flex flex-col justify-between rounded-2xl border-2 border-tm-primary bg-tm-elevated/80 p-7 shadow-[0_0_40px_-12px_rgba(117,103,248,0.35)]">
                <div className="absolute -top-3.5 right-6 rounded-full bg-tm-primary px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                  Most Popular
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-tm-text">Growth</h3>
                  <p className="mt-1 text-sm text-tm-muted">For scaling F-commerce brands running daily ads.</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="font-mono text-4xl font-bold text-tm-text">৳1,490</span>
                    <span className="text-sm text-tm-subtle">/ month</span>
                  </div>

                  <ul className="mt-7 space-y-3 text-sm text-tm-text/90">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Unlimited orders &amp; SKUs
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Direct API + Webhook Sync (Steadfast, Pathao, RedX, Paperfly)
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Daily Ad Spend &amp; Fixed Expense Tracking
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Historical COGS Snapshots
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Priority WhatsApp Support
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => goToAuth('signup')}
                  className="mt-8 w-full rounded-xl bg-tm-primary py-3 text-sm font-semibold text-white shadow-[0_0_40px_-12px_rgba(117,103,248,0.35)] hover:bg-tm-primary/90 transition-all"
                >
                  Get Started
                </button>
              </div>

              {/* Tier 3: Scale */}
              <div className="flex flex-col justify-between rounded-2xl border border-tm-border bg-tm-card p-7">
                <div>
                  <h3 className="text-lg font-semibold text-tm-text">Scale</h3>
                  <p className="mt-1 text-sm text-tm-muted">For high-volume brands &amp; multi-page operations.</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="font-mono text-4xl font-bold text-tm-text">৳2,990</span>
                    <span className="text-sm text-tm-subtle">/ month</span>
                  </div>

                  <ul className="mt-7 space-y-3 text-sm text-tm-muted">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Everything in Growth
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      1-on-1 Courier &amp; COGS Onboarding Setup
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Dedicated Reconciliation Assistance
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      Multi-Store Ready Roadmap Access
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => goToAuth('signup')}
                  className="mt-8 w-full rounded-xl border border-tm-border bg-tm-elevated py-3 text-sm font-semibold text-tm-text hover:bg-tm-border transition-colors"
                >
                  Get Started
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 8. FAQ ACCORDION ==================== */}
        <section id="faq" className="border-t border-tm-border/60 py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-tm-blue">FAQ</span>
              <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-tm-text sm:text-4xl">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="mt-12 space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx
                return (
                  <div key={item.q} className="rounded-xl border border-tm-border bg-tm-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between px-5 py-4 text-left text-sm sm:text-base font-medium text-tm-text hover:bg-tm-elevated/50 transition-colors"
                    >
                      <span>{item.q}</span>
                      <svg
                        className={`h-5 w-5 shrink-0 text-tm-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {isOpen && (
                      <div className="border-t border-tm-border/70 px-5 py-4 text-sm leading-relaxed text-tm-muted">
                        {item.a}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ==================== 9. FINAL CTA BANNER ==================== */}
        <section className="border-t border-tm-border/60 py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl border border-tm-primary/35 bg-gradient-to-br from-tm-card via-tm-elevated to-tm-card p-8 sm:p-12 text-center shadow-[0_0_40px_-12px_rgba(117,103,248,0.35)]">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-tm-primary/20 blur-3xl" />
              <h2 className="relative text-2xl sm:text-4xl font-bold tracking-tight text-tm-text">
                Stop flying blind on your F-commerce numbers.
              </h2>
              <p className="relative mx-auto mt-3 max-w-xl text-sm sm:text-base text-tm-muted">
                Upload your last 7 days of Steadfast or Pathao orders and see your real net margin in under 5 minutes.
              </p>
              <div className="relative mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => goToAuth('signup')}
                  className="w-full sm:w-auto rounded-xl bg-tm-primary px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_40px_-12px_rgba(117,103,248,0.35)] hover:bg-tm-primary/90 transition-all"
                >
                  Start Free Beta Now
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('calculator')}
                  className="w-full sm:w-auto rounded-xl border border-tm-border bg-tm-surface px-6 py-3.5 text-sm font-semibold text-tm-text hover:bg-tm-elevated transition-colors"
                >
                  Test Margin Calculator
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== MINIMAL FOOTER ==================== */}
      <footer className="border-t border-tm-border bg-tm-surface/80 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-col items-center sm:items-start gap-2">
            <Logo size="sm" />
            <div className="inline-flex items-center gap-1.5 rounded-full border border-tm-border bg-tm-card px-2.5 py-0.5 text-[11px] text-tm-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-tm-success" />
              Built in Dhaka, Bangladesh
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-tm-muted">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  scrollToSection(link.id)
                }}
                className="hover:text-tm-text transition-colors"
              >
                {link.label}
              </a>
            ))}
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault()
                navigate('privacy')
              }}
              className="hover:text-tm-text transition-colors"
            >
              Privacy
            </a>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://www.facebook.com/profile.php?id=61595787252621"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TrueMarginHub on Facebook"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-tm-border bg-tm-card text-[#94A3B8] hover:border-[#31C48D]/40 hover:text-[#31C48D] transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12Z" />
              </svg>
            </a>
            <p className="text-xs text-tm-subtle">&copy; 2026 TrueMarginHub. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
