import { useEffect, useState } from 'react'
import { Menu, User, X } from 'lucide-react'
import { Logo } from '../components/ui'
import { LanguageToggle } from '../components/LanguageToggle'
import { useApp } from '../store'
import { useTranslation } from '../lib/i18n'

type HeroRangeKey = '7d' | '30d' | '90d'
type SectionId = 'problem' | 'calculator' | 'features' | 'pricing' | 'faq'

interface WaterfallRow {
  labelKey:
    | 'landing.wfGrossRevenue'
    | 'landing.wfCogsPkg'
    | 'landing.wfMetaAds'
    | 'landing.wfCourierCod'
    | 'landing.wfReturnLoss'
    | 'landing.wfFixedProrated'
    | 'landing.wfFixedOp'
  value: number
  type: 'gross' | 'cost'
  barColor: string
  isReturn?: boolean
}

const HERO_DATASETS: Record<
  HeroRangeKey,
  {
    delivered: string
    returnRate: string
    gross: number
    lossTotal: number
    bars: number[]
    rows: WaterfallRow[]
  }
> = {
  '7d': {
    delivered: '246',
    returnRate: '15.2%',
    gross: 312000,
    lossTotal: 16800,
    bars: [38, 52, 46, 68, 86],
    rows: [
      { labelKey: 'landing.wfGrossRevenue', value: 312000, type: 'gross', barColor: 'bg-[#F8FAFC]' },
      { labelKey: 'landing.wfCogsPkg', value: -131000, type: 'cost', barColor: 'bg-[#94A3B8]' },
      { labelKey: 'landing.wfMetaAds', value: -54500, type: 'cost', barColor: 'bg-[#7C6CF6]' },
      { labelKey: 'landing.wfCourierCod', value: -24200, type: 'cost', barColor: 'bg-[#F59E0B]' },
      { labelKey: 'landing.wfReturnLoss', value: -16800, type: 'cost', barColor: 'bg-[#EF4444]', isReturn: true },
      { labelKey: 'landing.wfFixedProrated', value: -10500, type: 'cost', barColor: 'bg-[#5F6B80]' },
    ],
  },
  '30d': {
    delivered: '992',
    returnRate: '16.4%',
    gross: 1240000,
    lossTotal: 68200,
    bars: [42, 58, 52, 74, 96],
    rows: [
      { labelKey: 'landing.wfGrossRevenue', value: 1240000, type: 'gross', barColor: 'bg-[#F8FAFC]' },
      { labelKey: 'landing.wfCogsPkg', value: -520000, type: 'cost', barColor: 'bg-[#94A3B8]' },
      { labelKey: 'landing.wfMetaAds', value: -215000, type: 'cost', barColor: 'bg-[#7C6CF6]' },
      { labelKey: 'landing.wfCourierCod', value: -94500, type: 'cost', barColor: 'bg-[#F59E0B]' },
      { labelKey: 'landing.wfReturnLoss', value: -68200, type: 'cost', barColor: 'bg-[#EF4444]', isReturn: true },
      { labelKey: 'landing.wfFixedOp', value: -45000, type: 'cost', barColor: 'bg-[#5F6B80]' },
    ],
  },
  '90d': {
    delivered: '2,894',
    returnRate: '17.1%',
    gross: 3685000,
    lossTotal: 214000,
    bars: [48, 60, 72, 82, 98],
    rows: [
      { labelKey: 'landing.wfGrossRevenue', value: 3685000, type: 'gross', barColor: 'bg-[#F8FAFC]' },
      { labelKey: 'landing.wfCogsPkg', value: -1548000, type: 'cost', barColor: 'bg-[#94A3B8]' },
      { labelKey: 'landing.wfMetaAds', value: -642000, type: 'cost', barColor: 'bg-[#7C6CF6]' },
      { labelKey: 'landing.wfCourierCod', value: -281500, type: 'cost', barColor: 'bg-[#F59E0B]' },
      { labelKey: 'landing.wfReturnLoss', value: -214000, type: 'cost', barColor: 'bg-[#EF4444]', isReturn: true },
      { labelKey: 'landing.wfFixedOp', value: -135000, type: 'cost', barColor: 'bg-[#5F6B80]' },
    ],
  },
}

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
    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    </span>
  )
}

export function Landing() {
  const { navigate, systemSettings } = useApp()
  const { t } = useTranslation()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeNav, setActiveNav] = useState<SectionId>('problem')
  const [heroRange, setHeroRange] = useState<HeroRangeKey>('30d')
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)

  // Live True Margin Calculator state
  const [orders, setOrders] = useState(CALC_DEFAULTS.orders)
  const [price, setPrice] = useState(CALC_DEFAULTS.price)
  const [cogs, setCogs] = useState(CALC_DEFAULTS.cogs)
  const [returnRate, setReturnRate] = useState(CALC_DEFAULTS.returnRate)
  const [adSpend, setAdSpend] = useState(CALC_DEFAULTS.adSpend)
  const [deliveryFee, setDeliveryFee] = useState(CALC_DEFAULTS.deliveryFee)

  const navLinks: { id: SectionId; label: string }[] = [
    { id: 'problem', label: t('landing.navProblem') },
    { id: 'calculator', label: t('landing.navCalculator') },
    { id: 'features', label: t('landing.navFeatures') },
    { id: 'pricing', label: t('landing.navPricing') },
    { id: 'faq', label: t('landing.navFaq') },
  ]

  const faqItems = [
    { q: t('landing.faq1Q'), a: t('landing.faq1A') },
    { q: t('landing.faq2Q'), a: t('landing.faq2A') },
    { q: t('landing.faq3Q'), a: t('landing.faq3A') },
    { q: t('landing.faq4Q'), a: t('landing.faq4A') },
    { q: t('landing.faq5Q'), a: t('landing.faq5A') },
  ]

  useEffect(() => {
    const ids: SectionId[] = ['problem', 'calculator', 'features', 'pricing', 'faq']
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id as SectionId
            if (ids.includes(id)) setActiveNav(id)
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px' },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  const goToAuth = (mode: 'signin' | 'signup') => {
    setMobileMenuOpen(false)
    navigate('login', mode === 'signup' ? 'mode=signup' : undefined)
  }

  const scrollToSection = (id: SectionId) => {
    setMobileMenuOpen(false)
    setActiveNav(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  // Hero bento & waterfall calculations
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
          text: 'text-[#EF4444]',
          badge: 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30',
          label: t('landing.calcHealthLosing'),
        }
      : marginPct < 12
        ? {
            text: 'text-[#F59E0B]',
            badge: 'bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30',
            label: t('landing.calcHealthThin'),
          }
        : {
            text: 'text-[#10B981]',
            badge: 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30',
            label: t('landing.calcHealthHealthy'),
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
    <div className="min-h-screen bg-[#0B0E17] text-[#F8FAFC] antialiased selection:bg-[#6366F1]/35 selection:text-[#F8FAFC] overflow-x-hidden">
      {/* Ambient Top Dark Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(ellipse_65%_50%_at_50%_-10%,rgba(124,108,246,0.2),transparent_70%)]" />

      {systemSettings.announcementEnabled && systemSettings.announcementText && (
        <div className="border-b border-[#7C6CF6]/30 bg-[#6366F1]/15 px-4 py-2 text-center text-xs font-medium text-[#F8FAFC]">
          {systemSettings.announcementText}
        </div>
      )}

      {/* ==================== 1. MINIMAL CONNECTED PILL NAVBAR ==================== */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0E17]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center text-left rounded-lg focus:outline-none"
          >
            <Logo size="md" showSubtitle />
          </button>

          {/* Center: Connected Thin-Bordered Pill Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:inline-flex items-center rounded-full border border-white/15 bg-[#141928] p-0.5 divide-x divide-white/10"
          >
            {navLinks.map((link) => {
              const active = activeNav === link.id
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    scrollToSection(link.id)
                  }}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#6366F1] text-white shadow-[0_0_20px_-6px_rgba(99,102,241,0.7)]'
                      : 'text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F8FAFC]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? 'bg-[#10B981]' : 'border border-white/40 bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                  {link.label}
                </a>
              )
            })}
          </nav>

          {/* Right: EN | বাং Toggle + Circular Sign In Icon Button + Primary CTA */}
          <div className="hidden md:flex items-center gap-2.5">
            <LanguageToggle size="sm" />
            <button
              type="button"
              onClick={() => goToAuth('signin')}
              title={t('landing.navSignIn')}
              aria-label={t('landing.navSignIn')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#141928] text-[#F8FAFC] hover:border-[#7C6CF6] hover:bg-[#6366F1]/20 transition-colors"
            >
              <User className="h-4 w-4" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => goToAuth('signup')}
              className="rounded-full bg-[#6366F1] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_0_28px_-8px_rgba(99,102,241,0.65)] hover:bg-[#7C6CF6] transition-colors whitespace-nowrap"
            >
              {t('landing.navStartFree')}
            </button>
          </div>

          {/* Mobile Controls: Toggle + Hamburger */}
          <div className="flex items-center gap-2 md:hidden">
            <LanguageToggle size="sm" />
            <button
              type="button"
              aria-label="Toggle Menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#141928] text-[#F8FAFC]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#0F1320] px-4 pb-5 pt-3 shadow-2xl">
            <nav className="flex flex-col space-y-1.5 text-sm font-medium">
              {navLinks.map((link) => {
                const active = activeNav === link.id
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    className={`flex items-center gap-2.5 rounded-full px-3.5 py-2 text-left transition-colors ${
                      active ? 'bg-[#6366F1] text-white' : 'text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? 'bg-[#10B981]' : 'border border-white/40'
                      }`}
                    />
                    {link.label}
                  </button>
                )
              })}
            </nav>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => goToAuth('signin')}
                className="w-full rounded-full border border-white/15 bg-[#141928] py-2.5 text-sm font-medium text-[#F8FAFC]"
              >
                {t('landing.navSignIn')}
              </button>
              <button
                type="button"
                onClick={() => goToAuth('signup')}
                className="w-full rounded-full bg-[#6366F1] py-2.5 text-sm font-semibold text-white"
              >
                {t('landing.navStartFree')}
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ==================== 2. CENTERED EDITORIAL HERO ==================== */}
        <section className="pt-10 pb-8 sm:pt-14 sm:pb-10 lg:pt-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center relative">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#7C6CF6]/35 bg-[#6366F1]/12 px-3.5 py-1 text-xs font-medium text-[#C7D2FE] mb-5">
                <span className="h-2 w-2 rounded-full bg-[#10B981] animate-pulse" />
                {t('landing.heroBadge')}
              </div>

              <h1 className="text-[38px] leading-[1.12] font-extrabold tracking-[-0.03em] text-[#F8FAFC] sm:text-5xl lg:text-[56px] lg:leading-[1.1]">
                {t('landing.heroLine1')}{' '}
                <span className="relative inline-block whitespace-nowrap">
                  <span className="relative z-10 inline-block rounded-full border border-[#10B981]/50 bg-[#10B981]/20 px-4 py-0.5 text-[#34D399]">
                    {t('landing.heroHighlight')}
                  </span>
                  {/* Subtle hand-drawn emerald sparkle */}
                  <svg
                    className="pointer-events-none absolute -top-3 -right-5 h-6 w-6 text-[#10B981]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18" />
                  </svg>
                </span>{' '}
                <br className="hidden sm:inline" />
                {t('landing.heroLine3')}
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#94A3B8] sm:text-[17px]">
                {t('landing.heroSubtitle')}
              </p>

              {/* Tiny downward hand-drawn dashed arrow */}
              <div className="mt-5 flex justify-center" aria-hidden="true">
                <svg className="h-9 w-9 text-[#94A3B8]/70" viewBox="0 0 36 36" fill="none">
                  <path
                    d="M18 3C16.5 11 19.5 19 18 29"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeDasharray="3.5 3.5"
                  />
                  <path
                    d="M13 24.5L18 30L23 24.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* ==================== 3. MAIN 2-COLUMN BENTO SHOWCASE ==================== */}
            <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
              {/* LEFT BENTO CARD (Elevated dark slate outer frame with subtle amber/indigo rim) */}
              <div className="lg:col-span-5 rounded-3xl border border-[#F59E0B]/30 bg-gradient-to-br from-[#F59E0B]/15 via-[#141928] to-[#7C6CF6]/15 p-4 sm:p-5 flex flex-col">
                <div className="flex-1 rounded-2xl border border-white/10 bg-[#0F1320] p-5 sm:p-6 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#F8FAFC]">
                        {t('landing.bentoLeftTitle')}
                      </h2>
                      <span className="h-2.5 w-2.5 rounded-full bg-[#10B981] ring-4 ring-[#10B981]/20" />
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">{t('landing.bentoLeftSub')}</p>
                  </div>

                  {/* Two side-by-side dark tinted mini-cards */}
                  <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {/* Mini Card 1: Emerald Dark Glass + Geometric Grid */}
                    <button
                      type="button"
                      onClick={() => scrollToSection('features')}
                      className="group relative overflow-hidden rounded-2xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 text-left transition-transform hover:-translate-y-0.5 flex flex-col justify-between min-h-[168px]"
                    >
                      <svg
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-20 text-[#10B981]"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <defs>
                          <pattern id="mintGrid" width="22" height="22" patternUnits="userSpaceOnUse">
                            <path d="M 22 0 L 0 0 0 22" fill="none" stroke="currentColor" strokeWidth="0.8" />
                          </pattern>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#mintGrid)" />
                      </svg>
                      <div className="relative">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#10B981]/35 bg-[#141928] text-[#10B981] text-xs font-bold">
                          API
                        </span>
                        <h3 className="mt-3 text-sm font-bold text-[#F8FAFC] leading-snug">
                          {t('landing.bentoCard1Title')}
                        </h3>
                        <p className="mt-1 text-xs text-[#94A3B8]">{t('landing.bentoCard1Sub')}</p>
                      </div>
                      <span className="relative mt-4 inline-flex items-center text-xs font-semibold text-[#34D399] group-hover:underline">
                        {t('landing.bentoCard1Link')}
                      </span>
                    </button>

                    {/* Mini Card 2: Indigo/Purple Dark Glass + Diamond Grid */}
                    <button
                      type="button"
                      onClick={() => scrollToSection('calculator')}
                      className="group relative overflow-hidden rounded-2xl border border-[#6366F1]/35 bg-[#6366F1]/12 p-4 text-left transition-transform hover:-translate-y-0.5 flex flex-col justify-between min-h-[168px]"
                    >
                      <svg
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-20 text-[#7C6CF6]"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <defs>
                          <pattern id="lavenderDiamonds" width="24" height="24" patternUnits="userSpaceOnUse">
                            <path d="M12 0 L24 12 L12 24 L0 12 Z" fill="none" stroke="currentColor" strokeWidth="0.8" />
                          </pattern>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#lavenderDiamonds)" />
                      </svg>
                      <div className="relative">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#7C6CF6]/35 bg-[#141928] text-[#A5B4FC] text-xs font-bold">
                          CSV
                        </span>
                        <h3 className="mt-3 text-sm font-bold text-[#F8FAFC] leading-snug">
                          {t('landing.bentoCard2Title')}
                        </h3>
                        <p className="mt-1 text-xs text-[#94A3B8]">{t('landing.bentoCard2Sub')}</p>
                      </div>
                      <span className="relative mt-4 inline-flex items-center text-xs font-semibold text-[#A5B4FC] group-hover:underline">
                        {t('landing.bentoCard2Link')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT BENTO CARD (Elevated Dark Slate #141928 + floating P&L widgets) */}
              <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-gradient-to-br from-[#141928] via-[#111625] to-[#1A1F36] p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between min-h-[340px]">
                {/* Subtle dark architectural dot backdrop */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-25"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                />

                {/* Top Floating Row: Range Switcher + "Live BDT P&L ★" pill */}
                <div className="relative flex flex-wrap items-center justify-between gap-3">
                  <div
                    className="inline-flex rounded-full border border-white/10 bg-[#0B0E17]/85 p-1 text-[11px] font-semibold"
                    role="tablist"
                    aria-label="Preview range"
                  >
                    {(['7d', '30d', '90d'] as const).map((key) => {
                      const active = heroRange === key
                      return (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setHeroRange(key)}
                          className={`rounded-full px-3 py-1 transition-colors ${
                            active ? 'bg-[#6366F1] text-white' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                          }`}
                        >
                          {key.toUpperCase()}
                        </button>
                      )
                    })}
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0F1320]/90 px-3.5 py-1.5 text-xs font-semibold text-[#F8FAFC]">
                    <span>{t('landing.bentoRightBadge')}</span>
                    <span className="text-[#10B981]" aria-hidden="true">
                      ★
                    </span>
                  </div>
                </div>

                {/* Middle: Layered Floating Dark Dashboard Widgets */}
                <div className="relative my-6 grid grid-cols-1 gap-4 sm:grid-cols-2 items-end">
                  {/* Left Floating Card: Return & COD Loss */}
                  <div className="rounded-2xl border border-white/10 bg-[#0F1320]/95 p-4 sm:p-5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.75)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#94A3B8]">{t('landing.bentoLossTitle')}</span>
                      <span className="rounded-full bg-[#EF4444]/15 border border-[#EF4444]/35 px-2.5 py-0.5 text-[10px] font-semibold text-[#FCA5A5] whitespace-nowrap">
                        {t('landing.bentoLossTag')}
                      </span>
                    </div>
                    <p className="mt-2.5 font-mono text-2xl sm:text-[26px] font-bold tracking-tight text-[#F8FAFC] tabular-nums">
                      {formatBDT(heroData.lossTotal)}
                    </p>
                    <p className="mt-1.5 text-[11px] text-[#94A3B8]">{t('landing.bentoLossSub')}</p>
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-[#141928] border border-white/10 px-2 py-0.5 text-[10px] font-medium text-[#F8FAFC]">
                        Steadfast
                      </span>
                      <span className="rounded-full bg-[#141928] border border-white/10 px-2 py-0.5 text-[10px] font-medium text-[#F8FAFC]">
                        Pathao
                      </span>
                      <span className="rounded-full bg-[#141928] border border-white/10 px-2 py-0.5 text-[10px] font-medium text-[#F8FAFC]">
                        RedX
                      </span>
                    </div>
                  </div>

                  {/* Right Floating Card: True Net Profit + Emerald Vertical Bar Chart */}
                  <div className="rounded-2xl border border-white/10 bg-[#0F1320]/95 p-4 sm:p-5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.75)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#94A3B8]">{t('landing.bentoProfitTitle')}</span>
                      <span className="rounded-full bg-[#10B981]/15 border border-[#10B981]/35 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#34D399] whitespace-nowrap">
                        ↑ {heroMarginPct}%
                      </span>
                    </div>
                    <p className="mt-2.5 font-mono text-2xl sm:text-[28px] font-bold tracking-tight text-[#F8FAFC] tabular-nums">
                      {formatBDT(heroNetProfit)}
                    </p>

                    {/* Clean Emerald Vertical Bar Chart */}
                    <div className="mt-4 flex h-14 items-end gap-2" aria-hidden="true">
                      {heroData.bars.map((pct, i) => (
                        <div
                          key={i}
                          className={`flex-1 rounded-t-md transition-all duration-500 ${
                            i === heroData.bars.length - 1
                              ? 'bg-[#10B981]'
                              : i >= 2
                                ? 'bg-[#10B981]/65'
                                : 'bg-[#10B981]/30'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom-right Indigo/Purple pill CTA */}
                <div className="relative flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#94A3B8]">
                    {t('landing.wfDeliveredOrders')}: <strong className="font-mono text-[#F8FAFC]">{heroData.delivered}</strong> ·{' '}
                    {t('landing.wfReturnRate')}: <strong className="font-mono text-[#F59E0B]">{heroData.returnRate}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => goToAuth('signup')}
                    className="ml-auto rounded-full bg-[#6366F1] px-6 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-[#7C6CF6] transition-all shadow-[0_0_32px_-8px_rgba(99,102,241,0.65)] whitespace-nowrap"
                  >
                    {t('landing.bentoCta')}
                  </button>
                </div>
              </div>
            </div>

            {/* ==================== 4. BOTTOM 3-COLUMN EDITORIAL STRIP ==================== */}
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-6">
              {/* Left Column: Bold heading + amber underline + Indigo Watch Demo pill */}
              <div className="rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F8FAFC] leading-snug">
                    {t('landing.stripHeadingBefore')}
                    <span className="relative inline-block">
                      <span className="relative z-10">{t('landing.stripHeadingUnderline')}</span>
                      <span
                        className="absolute left-0 right-0 -bottom-0.5 h-1.5 rounded-full bg-[#F59E0B]/80"
                        aria-hidden="true"
                      />
                    </span>
                  </h2>
                  <p className="mt-3 text-sm text-[#94A3B8] leading-relaxed">{t('landing.stripSubtext')}</p>
                </div>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => scrollToSection('calculator')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#6366F1] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#7C6CF6] transition-colors shadow-[0_0_24px_-8px_rgba(99,102,241,0.6)]"
                  >
                    {t('landing.stripWatchDemo')}
                  </button>
                </div>
              </div>

              {/* Middle Column: Compact rounded highlight card with "NEW!" + emerald curved backing */}
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-7 flex flex-col justify-between">
                {/* Emerald curved backing SVG */}
                <svg
                  className="pointer-events-none absolute -right-8 -bottom-10 h-44 w-56 text-[#10B981]/15"
                  viewBox="0 0 220 180"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M40 160C10 120 35 45 105 28C165 13 215 62 205 125C195 180 80 195 40 160Z" />
                </svg>

                <div className="relative">
                  <span className="inline-block -rotate-3 rounded-full border border-[#10B981]/50 bg-[#10B981] px-3 py-0.5 font-mono text-[11px] font-bold tracking-wide text-[#0B0E17]">
                    {t('landing.stripNewTag')}
                  </span>
                  <h3 className="mt-4 text-lg sm:text-xl font-bold tracking-tight text-[#F8FAFC] leading-snug">
                    {t('landing.stripMidTitle')}
                  </h3>
                </div>
                <p className="relative mt-3 text-sm text-[#94A3B8] leading-relaxed">{t('landing.stripMidBody')}</p>
              </div>

              {/* Right Column: Overlapping dark indigo & emerald circles + 58% stat */}
              <div className="rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-7 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F8FAFC] tabular-nums">
                      {t('landing.stripStatPct')}
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#94A3B8] max-w-[170px] leading-snug">
                      {t('landing.stripStatTitle')}
                    </p>
                  </div>

                  {/* Nested Overlapping Circles: Indigo & Emerald Dark Translucent */}
                  <div className="relative flex h-28 w-36 shrink-0 items-center justify-end" aria-hidden="true">
                    <div className="absolute left-0 top-1 flex h-24 w-24 flex-col items-center justify-center rounded-full border border-[#6366F1]/45 bg-[#6366F1]/18 text-center p-1">
                      <span className="text-[9px] font-semibold text-[#C7D2FE] leading-tight">
                        {t('landing.stripCircleZero')}
                      </span>
                      <span className="mt-0.5 font-mono text-[11px] font-bold text-[#F8FAFC]">
                        {t('landing.stripCircleZeroAmt')}
                      </span>
                    </div>
                    <div className="relative z-10 flex h-20 w-20 flex-col items-center justify-center rounded-full border border-[#10B981]/60 bg-[#0F1320]/90 text-center p-1 shadow-lg">
                      <span className="text-[9px] font-semibold text-[#34D399] leading-tight">
                        {t('landing.stripCircleTwenty')}
                      </span>
                      <span className="mt-0.5 font-mono text-[11px] font-bold text-[#F8FAFC]">
                        {t('landing.stripCircleTwentyAmt')}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-[#94A3B8]">
                  <span>{t('landing.stripCircleZero')}: {t('landing.stripCircleZeroAmt')}</span>
                  <span className="font-semibold text-[#EF4444]">
                    {t('landing.stripCircleTwenty')}: {t('landing.stripCircleTwentyAmt')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 5. THE PROBLEM SECTION ==================== */}
        <section id="problem" className="border-t border-white/10 bg-[#0F1320] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-block rounded-full border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FCA5A5]">
                {t('landing.probEyebrow')}
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                {t('landing.probTitle')}
              </h2>
              <p className="mt-3 text-base text-[#94A3B8] leading-relaxed">{t('landing.probDesc')}</p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Pain Card 1 */}
              <div className="rounded-3xl border border-white/10 bg-[#141928] p-6 hover:border-[#EF4444]/45 transition-colors">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EF4444]/15 text-[#EF4444]">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z"
                    />
                  </svg>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#F8FAFC]">{t('landing.prob1Title')}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">{t('landing.prob1Body')}</p>
                <div className="mt-4 inline-flex items-center rounded-full bg-[#EF4444]/10 border border-[#EF4444]/30 px-3 py-1 font-mono text-xs font-medium text-[#FCA5A5]">
                  {t('landing.prob1Stat')}
                </div>
              </div>

              {/* Pain Card 2 */}
              <div className="rounded-3xl border border-white/10 bg-[#141928] p-6 hover:border-[#F59E0B]/45 transition-colors">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F59E0B]/15 text-[#F59E0B]">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#F8FAFC]">{t('landing.prob2Title')}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">{t('landing.prob2Body')}</p>
                <div className="mt-4 inline-flex items-center rounded-full bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-3 py-1 font-mono text-xs font-medium text-[#FCD34D]">
                  {t('landing.prob2Stat')}
                </div>
              </div>

              {/* Pain Card 3 */}
              <div className="rounded-3xl border border-white/10 bg-[#141928] p-6 hover:border-[#6366F1]/50 transition-colors">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6366F1]/18 text-[#A5B4FC]">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
                  </svg>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#F8FAFC]">{t('landing.prob3Title')}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">{t('landing.prob3Body')}</p>
                <div className="mt-4 inline-flex items-center rounded-full bg-[#6366F1]/12 border border-[#6366F1]/35 px-3 py-1 font-mono text-xs font-medium text-[#C7D2FE]">
                  {t('landing.prob3Stat')}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 6. INTERACTIVE TRUE MARGIN CALCULATOR ==================== */}
        <section id="calculator" className="border-t border-white/10 bg-[#0B0E17] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <span className="inline-block rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
                  {t('landing.calcEyebrow')}
                </span>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                  {t('landing.calcTitle')}
                </h2>
                <p className="mt-2.5 text-base text-[#94A3B8]">{t('landing.calcDesc')}</p>
              </div>
              <button
                type="button"
                onClick={resetCalculator}
                className="self-start sm:self-auto rounded-full border border-white/15 bg-[#141928] px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:border-white/30 hover:text-[#F8FAFC] transition-colors"
              >
                {t('landing.calcReset')}
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column: Sliders & Inputs */}
              <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-8 space-y-6">
                {/* Input 1: Monthly Orders */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="calcOrders" className="text-sm font-semibold text-[#F8FAFC]">
                      {t('landing.calcOrdersLabel')}
                    </label>
                    <div className="flex items-center rounded-full border border-white/15 bg-[#0B0E17] px-3 py-1">
                      <input
                        id="calcOrdersNum"
                        type="number"
                        min={10}
                        max={10000}
                        value={orders}
                        onChange={(e) => setOrders(Number(e.target.value))}
                        className="w-20 bg-transparent text-right font-mono text-sm font-semibold text-[#F8FAFC] focus:outline-none tabular-nums"
                      />
                      <span className="ml-1 text-xs text-[#94A3B8]">{t('landing.calcOrdersUnit')}</span>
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
                    <label htmlFor="calcPrice" className="text-sm font-semibold text-[#F8FAFC]">
                      {t('landing.calcPriceLabel')}
                    </label>
                    <div className="flex items-center rounded-full border border-white/15 bg-[#0B0E17] px-3 py-1">
                      <span className="mr-1 font-mono text-xs text-[#94A3B8]">৳</span>
                      <input
                        id="calcPriceNum"
                        type="number"
                        min={100}
                        max={20000}
                        value={price}
                        onChange={(e) => setPrice(Number(e.target.value))}
                        className="w-20 bg-transparent text-right font-mono text-sm font-semibold text-[#F8FAFC] focus:outline-none tabular-nums"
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
                    <label htmlFor="calcCogs" className="text-sm font-semibold text-[#F8FAFC]">
                      {t('landing.calcCogsLabel')}
                    </label>
                    <div className="flex items-center rounded-full border border-white/15 bg-[#0B0E17] px-3 py-1">
                      <span className="mr-1 font-mono text-xs text-[#94A3B8]">৳</span>
                      <input
                        id="calcCogsNum"
                        type="number"
                        min={50}
                        max={15000}
                        value={cogs}
                        onChange={(e) => setCogs(Number(e.target.value))}
                        className="w-20 bg-transparent text-right font-mono text-sm font-semibold text-[#F8FAFC] focus:outline-none tabular-nums"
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
                    <label htmlFor="calcReturnRate" className="text-sm font-semibold text-[#F8FAFC]">
                      {t('landing.calcReturnLabel')}
                    </label>
                    <div className="flex items-center rounded-full border border-[#EF4444]/40 bg-[#EF4444]/12 px-3 py-1">
                      <input
                        id="calcReturnRateNum"
                        type="number"
                        min={0}
                        max={60}
                        value={returnRate}
                        onChange={(e) => setReturnRate(Number(e.target.value))}
                        className="w-12 bg-transparent text-right font-mono text-sm font-semibold text-[#FCA5A5] focus:outline-none tabular-nums"
                      />
                      <span className="ml-0.5 font-mono text-xs text-[#FCA5A5]">%</span>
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
                    <label htmlFor="calcAdSpend" className="text-sm font-semibold text-[#F8FAFC]">
                      {t('landing.calcAdSpendLabel')}
                    </label>
                    <div className="flex items-center rounded-full border border-white/15 bg-[#0B0E17] px-3 py-1">
                      <span className="mr-1 font-mono text-xs text-[#94A3B8]">৳</span>
                      <input
                        id="calcAdSpendNum"
                        type="number"
                        min={0}
                        max={2000000}
                        value={adSpend}
                        onChange={(e) => setAdSpend(Number(e.target.value))}
                        className="w-24 bg-transparent text-right font-mono text-sm font-semibold text-[#F8FAFC] focus:outline-none tabular-nums"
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
                    <label htmlFor="calcDelivery" className="text-sm font-semibold text-[#F8FAFC]">
                      {t('landing.calcDeliveryLabel')}
                    </label>
                    <div className="flex items-center rounded-full border border-white/15 bg-[#0B0E17] px-3 py-1">
                      <span className="mr-1 font-mono text-xs text-[#94A3B8]">৳</span>
                      <input
                        id="calcDeliveryNum"
                        type="number"
                        min={40}
                        max={300}
                        value={deliveryFee}
                        onChange={(e) => setDeliveryFee(Number(e.target.value))}
                        className="w-16 bg-transparent text-right font-mono text-sm font-semibold text-[#F8FAFC] focus:outline-none tabular-nums"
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

              {/* Right Column: Elevated Dark Output Card */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-white/15 bg-[#141928] p-6 sm:p-8 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]">
                <div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                        {t('landing.calcEstimateTitle')}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-[#94A3B8]/80">
                        {t('landing.calcDeliveredReturned', {
                          delivered: deliveredOrders.toLocaleString('en-IN'),
                          returned: returnedOrders.toLocaleString('en-IN'),
                        })}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${healthTone.badge}`}>
                      {healthTone.label}
                    </span>
                  </div>

                  {/* Primary Metric: True Net Profit */}
                  <div className="mt-6">
                    <p className="text-xs font-medium text-[#94A3B8]">{t('landing.calcNetProfitLabel')}</p>
                    <div className="mt-1 flex items-baseline gap-3">
                      <span className={`font-mono text-3xl sm:text-4xl font-extrabold tabular-nums ${healthTone.text}`}>
                        {formatBDT(netProfit)}
                      </span>
                      <span className={`font-mono text-sm font-semibold tabular-nums ${healthTone.text}`}>
                        ({marginPct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>

                  {/* Stacked Bar Breakdown */}
                  <div className="mt-5">
                    <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#0B0E17]">
                      <div
                        className="bg-[#94A3B8] transition-all duration-300"
                        style={{ width: `${(totalCogs / denom) * 100}%` }}
                        title={t('landing.calcLegendCogs')}
                      />
                      <div
                        className="bg-[#7C6CF6] transition-all duration-300"
                        style={{ width: `${(safeAdSpend / denom) * 100}%` }}
                        title={t('landing.calcLegendAds')}
                      />
                      <div
                        className="bg-[#F59E0B] transition-all duration-300"
                        style={{ width: `${(courierFees / denom) * 100}%` }}
                        title={t('landing.calcLegendCourier')}
                      />
                      <div
                        className="bg-[#EF4444] transition-all duration-300"
                        style={{ width: `${(returnLoss / denom) * 100}%` }}
                        title={t('landing.calcLegendReturns')}
                      />
                      <div
                        className="bg-[#10B981] transition-all duration-300"
                        style={{ width: `${Math.max(0, netProfit / denom) * 100}%` }}
                        title={t('landing.calcLegendProfit')}
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#94A3B8]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#94A3B8]" />
                        {t('landing.calcLegendCogs')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#7C6CF6]" />
                        {t('landing.calcLegendAds')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                        {t('landing.calcLegendCourier')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                        {t('landing.calcLegendReturns')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                        {t('landing.calcLegendProfit')}
                      </span>
                    </div>
                  </div>

                  {/* Detailed Breakdown Table */}
                  <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[#94A3B8]">{t('landing.calcRowGross')}</span>
                      <span className="font-mono font-semibold text-[#F8FAFC] tabular-nums">{formatBDT(grossRevenue)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#94A3B8]">{t('landing.calcRowCogs')}</span>
                      <span className="font-mono text-[#F8FAFC] tabular-nums">{formatBDT(-totalCogs)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#94A3B8]">{t('landing.calcRowAds')}</span>
                      <span className="font-mono text-[#F8FAFC] tabular-nums">{formatBDT(-safeAdSpend)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#94A3B8]">{t('landing.calcRowCourierCod', { pct: codFeePct })}</span>
                      <span className="font-mono text-[#F59E0B] tabular-nums">{formatBDT(-courierFees)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2">
                      <span className="font-medium text-[#FCA5A5]">{t('landing.calcRowReturnLoss')}</span>
                      <span className="font-mono font-semibold text-[#EF4444] tabular-nums">{formatBDT(-returnLoss)}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="font-semibold text-[#94A3B8]">{t('landing.calcRowTotalCosts')}</span>
                      <span className="font-mono font-bold text-[#F8FAFC] tabular-nums">{formatBDT(totalCosts)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => goToAuth('signup')}
                    className="w-full rounded-full bg-[#6366F1] py-3.5 text-sm font-semibold text-white shadow-[0_0_32px_-8px_rgba(99,102,241,0.65)] hover:bg-[#7C6CF6] transition-all"
                  >
                    {t('landing.calcCta')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 7. CORE V1 FEATURES (DARK BENTO GRID) ==================== */}
        <section id="features" className="border-t border-white/10 bg-[#0F1320] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-block rounded-full border border-[#7C6CF6]/35 bg-[#6366F1]/12 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C7D2FE]">
                {t('landing.featEyebrow')}
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                {t('landing.featTitle')}
              </h2>
              <p className="mt-3 text-base text-[#94A3B8] leading-relaxed">{t('landing.featDesc')}</p>
            </div>

            {/* Bento Grid */}
            <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-6">
              {/* Feature 1 */}
              <div className="md:col-span-3 rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#10B981]/15 text-[#10B981]">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-[#F8FAFC]">{t('landing.feat1Title')}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{t('landing.feat1Body')}</p>
                </div>
                <div className="mt-6 rounded-2xl border border-white/10 bg-[#0B0E17] p-4 font-mono text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">{t('landing.feat1GrossCod')}</span>
                    <span className="font-semibold text-[#F8FAFC]">৳4,85,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94A3B8]">{t('landing.feat1Deductions')}</span>
                    <span className="font-semibold text-[#EF4444]">-৳3,62,400</span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2 font-bold">
                    <span className="text-[#10B981]">{t('landing.feat1NetProfit')}</span>
                    <span className="text-[#10B981]">৳1,22,600</span>
                  </div>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="md:col-span-3 rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#6366F1]/18 text-[#A5B4FC]">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-[#F8FAFC]">{t('landing.feat2Title')}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{t('landing.feat2Body')}</p>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B0E17] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[#F8FAFC]">Steadfast</span>
                    <span className="font-mono text-[11px] font-medium text-[#10B981]">API + Webhook</span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B0E17] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[#F8FAFC]">Pathao</span>
                    <span className="font-mono text-[11px] font-medium text-[#10B981]">API + Webhook</span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B0E17] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[#F8FAFC]">RedX</span>
                    <span className="font-mono text-[11px] font-medium text-[#10B981]">API + Webhook</span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B0E17] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[#F8FAFC]">Paperfly</span>
                    <span className="font-mono text-[11px] font-medium text-[#10B981]">API + CSV</span>
                  </div>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="md:col-span-4 rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#10B981]/15 text-[#10B981]">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <span className="rounded-full border border-white/10 bg-[#0B0E17] px-3 py-1 font-mono text-[11px] font-medium text-[#94A3B8]">
                    {t('landing.feat3Badge')}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-bold text-[#F8FAFC]">{t('landing.feat3Title')}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{t('landing.feat3Body')}</p>
                <div className="mt-5 overflow-x-auto rounded-2xl border border-white/10 bg-[#0B0E17]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-[11px] uppercase text-[#94A3B8]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">{t('landing.feat3ThSku')}</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">{t('landing.feat3ThDelivered')}</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">{t('landing.feat3ThReturn')}</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">{t('landing.feat3ThNet')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 font-mono tabular-nums">
                      <tr>
                        <td className="px-3.5 py-2.5 font-sans font-semibold text-[#F8FAFC]">Premium Panjabi (PNJ-04)</td>
                        <td className="px-3.5 py-2.5 text-right text-[#94A3B8]">248</td>
                        <td className="px-3.5 py-2.5 text-right font-medium text-[#10B981]">9.8%</td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-[#10B981]">+৳1,42,800</td>
                      </tr>
                      <tr>
                        <td className="px-3.5 py-2.5 font-sans font-semibold text-[#F8FAFC]">Smart Watch Ultra (SW-09)</td>
                        <td className="px-3.5 py-2.5 text-right text-[#94A3B8]">164</td>
                        <td className="px-3.5 py-2.5 text-right font-medium text-[#EF4444]">31.5%</td>
                        <td className="px-3.5 py-2.5 text-right font-bold text-[#EF4444]">-৳18,450</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Feature 4 & 5 Stacked */}
              <div className="md:col-span-2 flex flex-col gap-5">
                <div className="flex-1 rounded-3xl border border-white/10 bg-[#141928] p-6">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F59E0B]/15 text-[#F59E0B]">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#F8FAFC]">{t('landing.feat4Title')}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">{t('landing.feat4Body')}</p>
                </div>

                <div className="flex-1 rounded-3xl border border-white/10 bg-[#141928] p-6">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#7C6CF6]/18 text-[#A5B4FC]">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#F8FAFC]">{t('landing.feat5Title')}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">{t('landing.feat5Body')}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 8. HOW IT WORKS (3-STEP FLOW) ==================== */}
        <section className="border-t border-white/10 bg-[#0B0E17] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="inline-block rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
                {t('landing.howEyebrow')}
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                {t('landing.howTitle')}
              </h2>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3 relative">
              <div className="rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#7C6CF6]/45 bg-[#0B0E17] font-mono text-sm font-bold text-[#A5B4FC]">
                  01
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#F8FAFC]">{t('landing.how1Title')}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{t('landing.how1Body')}</p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#141928] p-6 sm:p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#F59E0B]/45 bg-[#0B0E17] font-mono text-sm font-bold text-[#FCD34D]">
                  02
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#F8FAFC]">{t('landing.how2Title')}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{t('landing.how2Body')}</p>
              </div>

              <div className="rounded-3xl border border-[#10B981]/35 bg-[#141928] p-6 sm:p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#10B981]/50 bg-[#10B981]/15 font-mono text-sm font-bold text-[#34D399]">
                  03
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#F8FAFC]">{t('landing.how3Title')}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{t('landing.how3Body')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 9. PRICING SECTION ==================== */}
        <section id="pricing" className="border-t border-white/10 bg-[#0F1320] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="inline-block rounded-full border border-[#7C6CF6]/35 bg-[#6366F1]/12 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C7D2FE]">
                {t('landing.priceEyebrow')}
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                {t('landing.priceTitle')}
              </h2>
              <p className="mt-3 text-base text-[#94A3B8]">{t('landing.priceDesc')}</p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3 items-stretch">
              {/* Tier 1: Beta Starter */}
              <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#141928] p-7">
                <div>
                  <h3 className="text-lg font-bold text-[#F8FAFC]">{t('landing.tier1Title')}</h3>
                  <p className="mt-1 text-sm text-[#94A3B8]">{t('landing.tier1Desc')}</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="font-mono text-4xl font-extrabold text-[#F8FAFC]">৳0</span>
                    <span className="text-sm text-[#94A3B8]">{t('landing.pricePerMonth')}</span>
                  </div>

                  <ul className="mt-7 space-y-3 text-sm text-[#94A3B8]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier1F1')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier1F2')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier1F3')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier1F4')}</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => goToAuth('signup')}
                  className="mt-8 w-full rounded-full border border-white/15 bg-[#0B0E17] py-3 text-sm font-semibold text-[#F8FAFC] hover:border-[#6366F1] transition-colors"
                >
                  {t('landing.tier1Cta')}
                </button>
              </div>

              {/* Tier 2: Growth */}
              <div className="relative flex flex-col justify-between rounded-3xl border-2 border-[#6366F1] bg-[#181E32] p-7 shadow-[0_0_48px_-14px_rgba(99,102,241,0.45)]">
                <div className="absolute -top-3.5 right-6 rounded-full bg-[#6366F1] px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                  {t('landing.tier2Badge')}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#F8FAFC]">{t('landing.tier2Title')}</h3>
                  <p className="mt-1 text-sm text-[#94A3B8]">{t('landing.tier2Desc')}</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="font-mono text-4xl font-extrabold text-[#F8FAFC]">৳1,490</span>
                    <span className="text-sm text-[#94A3B8]">{t('landing.pricePerMonth')}</span>
                  </div>

                  <ul className="mt-7 space-y-3 text-sm text-[#F8FAFC]/90">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier2F1')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier2F2')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier2F3')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier2F4')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier2F5')}</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => goToAuth('signup')}
                  className="mt-8 w-full rounded-full bg-[#6366F1] py-3 text-sm font-semibold text-white shadow-[0_0_28px_-6px_rgba(99,102,241,0.6)] hover:bg-[#7C6CF6] transition-all"
                >
                  {t('landing.tier2Cta')}
                </button>
              </div>

              {/* Tier 3: Scale */}
              <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#141928] p-7">
                <div>
                  <h3 className="text-lg font-bold text-[#F8FAFC]">{t('landing.tier3Title')}</h3>
                  <p className="mt-1 text-sm text-[#94A3B8]">{t('landing.tier3Desc')}</p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="font-mono text-4xl font-extrabold text-[#F8FAFC]">৳2,990</span>
                    <span className="text-sm text-[#94A3B8]">{t('landing.pricePerMonth')}</span>
                  </div>

                  <ul className="mt-7 space-y-3 text-sm text-[#94A3B8]">
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier3F1')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier3F2')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier3F3')}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckIcon />
                      <span>{t('landing.tier3F4')}</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => goToAuth('signup')}
                  className="mt-8 w-full rounded-full border border-white/15 bg-[#0B0E17] py-3 text-sm font-semibold text-[#F8FAFC] hover:border-[#6366F1] transition-colors"
                >
                  {t('landing.tier3Cta')}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 10. FAQ ACCORDION ==================== */}
        <section id="faq" className="border-t border-white/10 bg-[#0B0E17] py-20 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <span className="inline-block rounded-full border border-[#7C6CF6]/35 bg-[#6366F1]/12 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C7D2FE]">
                {t('landing.faqEyebrow')}
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
                {t('landing.faqTitle')}
              </h2>
            </div>

            <div className="mt-12 space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaqIdx === idx
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border transition-colors overflow-hidden ${
                      isOpen ? 'border-[#6366F1]/50 bg-[#141928]' : 'border-white/10 bg-[#141928]/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm sm:text-base font-semibold text-[#F8FAFC] hover:bg-white/[0.03] transition-colors"
                    >
                      <span>{item.q}</span>
                      <svg
                        className={`h-5 w-5 shrink-0 text-[#94A3B8] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {isOpen && (
                      <div className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-[#94A3B8]">
                        {item.a}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ==================== 11. FINAL CTA BANNER ==================== */}
        <section className="border-t border-white/10 bg-[#0B0E17] py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl border border-[#7C6CF6]/35 bg-gradient-to-br from-[#141928] via-[#191F34] to-[#141928] p-8 sm:p-12 text-center shadow-[0_0_50px_-14px_rgba(99,102,241,0.35)]">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-[#6366F1]/25 blur-3xl" />
              <h2 className="relative text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F8FAFC]">
                {t('landing.ctaTitle')}
              </h2>
              <p className="relative mx-auto mt-3 max-w-xl text-sm sm:text-base text-[#94A3B8]">
                {t('landing.ctaDesc')}
              </p>
              <div className="relative mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => goToAuth('signup')}
                  className="w-full sm:w-auto rounded-full bg-[#6366F1] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_0_32px_-8px_rgba(99,102,241,0.65)] hover:bg-[#7C6CF6] transition-all"
                >
                  {t('landing.ctaPrimary')}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('calculator')}
                  className="w-full sm:w-auto rounded-full border border-white/15 bg-[#0F1320] px-6 py-3.5 text-sm font-semibold text-[#F8FAFC] hover:border-white/30 transition-colors"
                >
                  {t('landing.ctaSecondary')}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== MINIMAL DARK FOOTER ==================== */}
      <footer className="border-t border-white/10 bg-[#0F1320] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-col items-center sm:items-start gap-2">
            <Logo size="sm" />
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#141928] px-3 py-0.5 text-[11px] font-medium text-[#94A3B8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              {t('landing.footerBuiltIn')}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-[#94A3B8]">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  scrollToSection(link.id)
                }}
                className="hover:text-[#F8FAFC] transition-colors"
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
              className="hover:text-[#F8FAFC] transition-colors"
            >
              {t('landing.footerPrivacy')}
            </a>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://www.facebook.com/profile.php?id=61595787252621"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TrueMarginHub on Facebook"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#141928] text-[#94A3B8] hover:border-[#10B981]/50 hover:text-[#10B981] transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12Z" />
              </svg>
            </a>
            <p className="text-xs text-[#94A3B8]/80">{t('landing.footerCopyright')}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
