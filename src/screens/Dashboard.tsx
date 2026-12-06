import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  CircleDollarSign,
  Package,
  Percent,
  RefreshCw,
  ShoppingBag,
  TrendingDown,
  Truck,
  Upload,
  Wallet,
} from 'lucide-react'
import { Badge, Button, Card, CardHeader, EmptyState, MetricCard, Skeleton, cx } from '../components/ui'
import { LineChart } from '../components/charts'
import { PageHeader } from '../components/Shell'
import { useApp } from '../store'
import { useTranslation } from '../lib/i18n'
import { fmtBDT, fmtCompact, ranges, type RangeKey } from '../data'
import { financeApi, type TrueMarginResponse } from '../lib/api'

export function Dashboard() {
  const { range, setRange, navigate, toast } = useApp()
  const { t } = useTranslation()
  const [data, setData] = useState<TrueMarginResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const rangeSpan =
    range === 'Today' ? t('ranges.todaySpan') : range === '7D' ? t('ranges.sevenDaysSpan') : t('ranges.thirtyDaysSpan')
  const rangeLabel =
    range === 'Today' ? t('ranges.todayLabel') : range === '7D' ? t('ranges.sevenDaysLabel') : t('ranges.thirtyDaysLabel')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await financeApi.getTrueMargin(ranges[range].apiParam)
      setData(res)
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('dashboard.loadErrorDefault')
      setError(msg)
      toast({ title: t('dashboard.loadErrorTitle'), body: msg, tone: 'warning' })
    } finally {
      setLoading(false)
    }
  }, [range, t, toast])

  useEffect(() => {
    void load()
  }, [load])

  const wf = data?.waterfall
  const counts = data?.counts
  const isEmpty =
    data &&
    counts?.totalOrders === 0 &&
    wf?.adSpend === 0 &&
    wf?.fixedAndOtherExpenses === 0

  const gross = wf?.grossRevenue ?? 0
  const barPct = (amt: number) => (gross > 0 ? Math.min(100, Math.max(2, (Math.abs(amt) / gross) * 100)) : 0)

  const waterfallRows = wf
    ? [
        {
          label: t('dashboard.wfGrossTitle'),
          amount: wf.grossRevenue,
          isCredit: true,
          color: '#31C48D',
          desc: t('dashboard.wfGrossDesc', { count: counts?.deliveredOrders ?? 0 }),
        },
        {
          label: t('dashboard.wfCogsTitle'),
          amount: -wf.cogsAndPackaging,
          isCredit: false,
          color: '#929DB0',
          desc: t('dashboard.wfCogsDesc'),
        },
        {
          label: t('dashboard.wfCourierTitle'),
          amount: -wf.courierAndCodFees,
          isCredit: false,
          color: '#4E9BFF',
          desc: t('dashboard.wfCourierDesc'),
        },
        {
          label: t('dashboard.wfReturnTitle'),
          amount: -wf.returnLoss,
          isCredit: false,
          color: '#F16B75',
          desc: t('dashboard.wfReturnDesc', {
            count: counts?.returnedOrders ?? 0,
            rate: counts?.returnRatePct ?? 0,
          }),
        },
        {
          label: t('dashboard.wfAdsTitle'),
          amount: -wf.adSpend,
          isCredit: false,
          color: '#7567F8',
          desc: t('dashboard.wfAdsDesc'),
        },
        {
          label: t('dashboard.wfFixedTitle'),
          amount: -wf.fixedAndOtherExpenses,
          isCredit: false,
          color: '#F4B860',
          desc: t('dashboard.wfFixedDesc'),
        },
      ]
    : []

  const rangeTabs: { id: RangeKey; label: string }[] = [
    { id: 'Today', label: t('ranges.todayShort') },
    { id: '7D', label: t('ranges.sevenDaysShort') },
    { id: '30D', label: t('ranges.thirtyDaysShort') },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('dashboard.pageTitle')}
        description={t('dashboard.pageDesc', { span: rangeSpan })}
        meta={
          wf && (
            <Badge color={wf.trueNetProfit >= 0 ? '#31C48D' : '#F16B75'}>
              {t('dashboard.netMarginBadge', { pct: wf.trueNetMarginPct.toFixed(1) })}
            </Badge>
          )
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div role="tablist" aria-label={t('ranges.rangeLabel')} className="inline-flex h-9 items-center rounded-control border border-line bg-elevated p-0.5 text-meta">
              {rangeTabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={range === item.id}
                  onClick={() => setRange(item.id)}
                  className={cx(
                    'rounded-[6px] px-2.5 py-1 font-medium transition-colors whitespace-nowrap',
                    range === item.id ? 'bg-primary text-white shadow-xs' : 'text-muted hover:text-fg',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <Button variant="secondary" onClick={() => void load()} loading={loading}>
              {!loading && <RefreshCw className="size-4 text-muted" />} {t('dashboard.refreshBtn')}
            </Button>
          </div>
        }
      />

      {loading && !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[126px] rounded-card" />
            ))}
          </div>
          <Skeleton className="h-[360px] rounded-card" />
        </div>
      ) : error && !data ? (
        <Card className="p-6">
          <EmptyState
            icon={<TrendingDown className="size-5 text-danger" />}
            title={t('dashboard.errorTitle')}
            body={error}
            action={
              <Button variant="primary" onClick={() => void load()}>
                {t('dashboard.retryBtn')}
              </Button>
            }
          />
        </Card>
      ) : isEmpty ? (
        <Card className="p-6">
          <EmptyState
            icon={<CircleDollarSign className="size-5 text-primary-hi" />}
            title={t('dashboard.emptyPeriodTitle')}
            body={t('dashboard.emptyPeriodBody')}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="secondary" onClick={() => navigate('products')}>
                  <Package className="size-4" /> {t('dashboard.ctaAddProducts')}
                </Button>
                <Button variant="primary" onClick={() => navigate('orders')}>
                  <Upload className="size-4" /> {t('dashboard.ctaImportOrders')}
                </Button>
                <Button variant="secondary" onClick={() => navigate('expenses')}>
                  <Wallet className="size-4" /> {t('dashboard.ctaLogAdSpend')}
                </Button>
              </div>
            }
          />
        </Card>
      ) : (
        wf &&
        counts && (
          <>
            {/* 4 Core V1 KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                highlight
                label={t('dashboard.kpiGrossLabel')}
                icon={<CircleDollarSign className="size-[18px]" />}
                value={fmtBDT(wf.grossRevenue)}
                foot={t('dashboard.kpiGrossFoot', {
                  delivered: counts.deliveredOrders,
                  pending: counts.pendingOrders,
                })}
              />
              <MetricCard
                label={t('dashboard.kpiNetLabel')}
                icon={<Percent className="size-[18px]" />}
                iconColor={wf.trueNetProfit >= 0 ? '#31C48D' : '#F16B75'}
                value={
                  <span className={wf.trueNetProfit >= 0 ? 'text-success' : 'text-danger'}>
                    {fmtBDT(wf.trueNetProfit)}
                  </span>
                }
                foot={t('dashboard.kpiNetFoot', { pct: wf.trueNetMarginPct.toFixed(1) })}
              />
              <MetricCard
                label={t('dashboard.kpiReturnLabel')}
                icon={<Truck className="size-[18px]" />}
                iconColor="#F16B75"
                value={`${counts.returnRatePct.toFixed(1)}%`}
                foot={t('dashboard.kpiReturnFoot', {
                  returned: counts.returnedOrders,
                  loss: fmtBDT(wf.returnLoss),
                })}
              />
              <MetricCard
                label={t('dashboard.kpiAdFixedLabel')}
                icon={<Wallet className="size-[18px]" />}
                iconColor="#7567F8"
                value={fmtBDT(wf.adSpend + wf.fixedAndOtherExpenses)}
                foot={t('dashboard.kpiAdFixedFoot', {
                  ads: fmtCompact(wf.adSpend),
                  fixed: fmtCompact(wf.fixedAndOtherExpenses),
                })}
              />
            </div>

            {/* Profit Waterfall + Daily Chart */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <Card className="p-5 xl:col-span-7">
                <CardHeader
                  className="px-0 pt-0"
                  title={t('dashboard.waterfallCardTitle')}
                  subtitle={t('dashboard.waterfallCardDesc')}
                  action={
                    <Badge color={wf.trueNetProfit >= 0 ? '#31C48D' : '#F16B75'}>
                      {t('dashboard.waterfallNetBadge', { pct: wf.trueNetMarginPct.toFixed(1) })}
                    </Badge>
                  }
                />

                <div className="space-y-2.5">
                  {waterfallRows.map((row) => (
                    <div key={row.label} className="rounded-card border border-line bg-elevated/60 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-body font-medium text-fg">{row.label}</div>
                          <div className="text-micro text-subtle">{row.desc}</div>
                        </div>
                        <div className={cx('text-[15px] font-semibold tabular', row.isCredit ? 'text-success' : 'text-danger')}>
                          {row.isCredit ? `+${fmtBDT(row.amount)}` : fmtBDT(row.amount)}
                        </div>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#1F2A3C]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${barPct(row.amount)}%`, background: row.color }}
                        />
                      </div>
                    </div>
                  ))}

                  {/* Final Net Profit Summary Row */}
                  <div
                    className={cx(
                      'flex flex-wrap items-center justify-between gap-2 rounded-card border-2 p-4',
                      wf.trueNetProfit >= 0
                        ? 'border-success/40 bg-success/10'
                        : 'border-danger/40 bg-danger/10',
                    )}
                  >
                    <div>
                      <div className={cx('text-[15px] font-bold', wf.trueNetProfit >= 0 ? 'text-success' : 'text-danger')}>
                        {t('dashboard.wfFinalTitle')}
                      </div>
                      <div className="text-micro text-muted">
                        {t('dashboard.wfFinalDesc')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={cx('text-[20px] font-bold tabular', wf.trueNetProfit >= 0 ? 'text-success' : 'text-danger')}>
                        {fmtBDT(wf.trueNetProfit)}
                      </div>
                      <div className="text-micro font-medium text-muted tabular">
                        {t('dashboard.wfFinalMarginSub', { pct: wf.trueNetMarginPct.toFixed(1) })}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-5 xl:col-span-5">
                <CardHeader
                  className="px-0 pt-0"
                  title={t('dashboard.trendTitle')}
                  subtitle={t('dashboard.trendDesc', { label: rangeLabel })}
                />
                {data && data.dailySeries.length > 0 ? (
                  <div className="pt-2">
                    <LineChart
                      labels={data.dailySeries.map((d) => d.label)}
                      series={[
                        { name: t('dashboard.trendSeriesRevenue'), data: data.dailySeries.map((d) => d.revenue), color: '#7567F8', fill: true },
                        { name: t('dashboard.trendSeriesProfit'), data: data.dailySeries.map((d) => d.profit), color: '#31C48D', fill: true },
                      ]}
                      height={310}
                      format={(v) => fmtCompact(v)}
                    />
                  </div>
                ) : (
                  <EmptyState
                    icon={<ShoppingBag className="size-5" />}
                    title={t('dashboard.trendEmptyTitle')}
                    body={t('dashboard.trendEmptyBody')}
                  />
                )}
              </Card>
            </div>

            {/* SKU-wise Profit / Loss Table */}
            <Card className="overflow-hidden">
              <CardHeader
                title={t('dashboard.skuTableTitle')}
                subtitle={t('dashboard.skuTableDesc')}
                action={
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="ghost" onClick={() => navigate('products')}>
                      {t('dashboard.manageCogsBtn')} <ArrowRight className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => navigate('orders')}>
                      {t('dashboard.manageOrdersBtn')} <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                }
              />

              {data && data.skuBreakdown.length === 0 ? (
                <EmptyState
                  icon={<Package className="size-5" />}
                  title={t('dashboard.skuEmptyTitle')}
                  body={t('dashboard.skuEmptyBody')}
                  action={
                    <Button variant="primary" onClick={() => navigate('orders')}>
                      {t('dashboard.goToOrdersBtn')}
                    </Button>
                  }
                />
              ) : (
                <div className="scroll-thin overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-body">
                    <thead>
                      <tr className="border-y border-line bg-white/[0.015] text-meta text-subtle">
                        <th className="px-5 py-3 font-medium">{t('dashboard.thProductSku')}</th>
                        <th className="px-3 py-3 text-right font-medium">{t('dashboard.thDelivered')}</th>
                        <th className="px-3 py-3 text-right font-medium">{t('dashboard.thReturned')}</th>
                        <th className="px-3 py-3 text-right font-medium">{t('dashboard.thReturnRate')}</th>
                        <th className="px-3 py-3 text-right font-medium">{t('dashboard.thRevenue')}</th>
                        <th className="px-3 py-3 text-right font-medium">{t('dashboard.thCogsPkg')}</th>
                        <th className="px-3 py-3 text-right font-medium">{t('dashboard.thCourierReturn')}</th>
                        <th className="px-3 py-3 text-right font-medium">{t('dashboard.thNetContribution')}</th>
                        <th className="px-5 py-3 text-right font-medium">{t('dashboard.thMarginPct')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {data?.skuBreakdown.map((row) => (
                        <tr key={row.sku} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="font-medium text-fg">{row.productName}</div>
                            <div className="font-mono text-micro text-subtle">{row.sku}</div>
                          </td>
                          <td className="px-3 py-3.5 text-right tabular text-fg">{row.deliveredCount}</td>
                          <td className="px-3 py-3.5 text-right tabular text-danger">{row.returnedCount}</td>
                          <td className="px-3 py-3.5 text-right tabular text-muted">{row.returnRatePct.toFixed(1)}%</td>
                          <td className="px-3 py-3.5 text-right font-medium tabular text-fg">{fmtBDT(row.revenue)}</td>
                          <td className="px-3 py-3.5 text-right tabular text-muted">{fmtBDT(row.cogs)}</td>
                          <td className="px-3 py-3.5 text-right tabular text-muted">{fmtBDT(row.courierAndReturnCost)}</td>
                          <td
                            className={cx(
                              'px-3 py-3.5 text-right font-semibold tabular',
                              row.netContribution >= 0 ? 'text-success' : 'text-danger',
                            )}
                          >
                            {fmtBDT(row.netContribution)}
                          </td>
                          <td className="px-5 py-3.5 text-right tabular">
                            <Badge color={row.marginPct >= 20 ? '#31C48D' : row.marginPct >= 0 ? '#F4B860' : '#F16B75'}>
                              {row.marginPct.toFixed(1)}%
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )
      )}
    </div>
  )
}
