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
import { Badge, Button, Card, CardHeader, EmptyState, MetricCard, Segmented, Skeleton, cx } from '../components/ui'
import { LineChart } from '../components/charts'
import { PageHeader } from '../components/Shell'
import { useApp } from '../store'
import { fmtBDT, fmtCompact, ranges, type RangeKey } from '../data'
import { financeApi, type TrueMarginResponse } from '../lib/api'

export function Dashboard() {
  const { range, setRange, navigate, toast } = useApp()
  const [data, setData] = useState<TrueMarginResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await financeApi.getTrueMargin(ranges[range].apiParam)
      setData(res)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load True Margin metrics'
      setError(msg)
      toast({ title: 'Could not load dashboard', body: msg, tone: 'warning' })
    } finally {
      setLoading(false)
    }
  }, [range, toast])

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
          label: 'Gross Sales (Delivered COD)',
          amount: wf.grossRevenue,
          isCredit: true,
          color: '#31C48D',
          desc: `${counts?.deliveredOrders ?? 0} delivered orders`,
        },
        {
          label: 'COGS & Packaging',
          amount: -wf.cogsAndPackaging,
          isCredit: false,
          color: '#929DB0',
          desc: 'Product cost + packaging on delivered orders',
        },
        {
          label: 'Courier & COD Fees',
          amount: -wf.courierAndCodFees,
          isCredit: false,
          color: '#4E9BFF',
          desc: 'Delivery + COD collection charges on delivered parcels',
        },
        {
          label: 'Return Loss',
          amount: -wf.returnLoss,
          isCredit: false,
          color: '#F16B75',
          desc: `${counts?.returnedOrders ?? 0} returned orders (${counts?.returnRatePct ?? 0}% return rate)`,
        },
        {
          label: 'Meta Ad Spend',
          amount: -wf.adSpend,
          isCredit: false,
          color: '#7567F8',
          desc: 'Logged daily ad spend in selected period',
        },
        {
          label: 'Fixed & Other Expenses',
          amount: -wf.fixedAndOtherExpenses,
          isCredit: false,
          color: '#F4B860',
          desc: 'Rent, salaries, utilities & miscellaneous',
        },
      ]
    : []

  return (
    <div className="space-y-6">
      <PageHeader
        title="True Margin Dashboard"
        description={`Real unit economics for ${ranges[range].span} — reconciled from SQLite orders, COGS, courier fees & expenses.`}
        meta={
          wf && (
            <Badge color={wf.trueNetProfit >= 0 ? '#31C48D' : '#F16B75'}>
              Net Margin: {wf.trueNetMarginPct.toFixed(1)}%
            </Badge>
          )
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              options={['Today', '7D', '30D'] as RangeKey[]}
              value={range}
              onChange={setRange}
            />
            <Button variant="secondary" onClick={() => void load()} loading={loading}>
              {!loading && <RefreshCw className="size-4 text-muted" />} Refresh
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
            title="Unable to fetch True Margin data"
            body={error}
            action={
              <Button variant="primary" onClick={() => void load()}>
                Retry
              </Button>
            }
          />
        </Card>
      ) : isEmpty ? (
        <Card className="p-6">
          <EmptyState
            icon={<CircleDollarSign className="size-5 text-primary-hi" />}
            title="No orders or expenses logged in this period"
            body="Add your product SKUs with COGS, import a Steadfast/Pathao/RedX CSV or add an order, and log Meta ad spend to see your True Net Margin."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="secondary" onClick={() => navigate('products')}>
                  <Package className="size-4" /> Add Products & COGS
                </Button>
                <Button variant="primary" onClick={() => navigate('orders')}>
                  <Upload className="size-4" /> Import Orders CSV
                </Button>
                <Button variant="secondary" onClick={() => navigate('expenses')}>
                  <Wallet className="size-4" /> Log Ad Spend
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
                label="Gross Sales (Delivered)"
                icon={<CircleDollarSign className="size-[18px]" />}
                value={fmtBDT(wf.grossRevenue)}
                foot={`${counts.deliveredOrders} delivered · ${counts.pendingOrders} pending`}
              />
              <MetricCard
                label="True Net Profit"
                icon={<Percent className="size-[18px]" />}
                iconColor={wf.trueNetProfit >= 0 ? '#31C48D' : '#F16B75'}
                value={
                  <span className={wf.trueNetProfit >= 0 ? 'text-success' : 'text-danger'}>
                    {fmtBDT(wf.trueNetProfit)}
                  </span>
                }
                foot={`${wf.trueNetMarginPct.toFixed(1)}% true net margin`}
              />
              <MetricCard
                label="Return Rate & Loss"
                icon={<Truck className="size-[18px]" />}
                iconColor="#F16B75"
                value={`${counts.returnRatePct.toFixed(1)}%`}
                foot={`${counts.returnedOrders} returned · ${fmtBDT(wf.returnLoss)} lost`}
              />
              <MetricCard
                label="Ad Spend & Fixed Costs"
                icon={<Wallet className="size-[18px]" />}
                iconColor="#7567F8"
                value={fmtBDT(wf.adSpend + wf.fixedAndOtherExpenses)}
                foot={`Ads ${fmtCompact(wf.adSpend)} · Fixed ${fmtCompact(wf.fixedAndOtherExpenses)}`}
              />
            </div>

            {/* Profit Waterfall + Daily Chart */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <Card className="p-5 xl:col-span-7">
                <CardHeader
                  className="px-0 pt-0"
                  title="True Margin Profit Waterfall"
                  subtitle="Gross Sales − COGS − Courier/COD Fees − Return Loss − Ad Spend − Fixed Costs"
                  action={
                    <Badge color={wf.trueNetProfit >= 0 ? '#31C48D' : '#F16B75'}>
                      {wf.trueNetMarginPct.toFixed(1)}% Net Margin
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
                        True Net Profit
                      </div>
                      <div className="text-micro text-muted">
                        Actual cash profit after all product, courier, return, ad & fixed costs
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={cx('text-[20px] font-bold tabular', wf.trueNetProfit >= 0 ? 'text-success' : 'text-danger')}>
                        {fmtBDT(wf.trueNetProfit)}
                      </div>
                      <div className="text-micro font-medium text-muted tabular">
                        {wf.trueNetMarginPct.toFixed(1)}% of Gross Revenue
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-5 xl:col-span-5">
                <CardHeader
                  className="px-0 pt-0"
                  title="Daily Revenue vs Net Profit"
                  subtitle={`${ranges[range].label} trend`}
                />
                {data && data.dailySeries.length > 0 ? (
                  <div className="pt-2">
                    <LineChart
                      labels={data.dailySeries.map((d) => d.label)}
                      series={[
                        { name: 'Revenue', data: data.dailySeries.map((d) => d.revenue), color: '#7567F8', fill: true },
                        { name: 'Net Profit', data: data.dailySeries.map((d) => d.profit), color: '#31C48D', fill: true },
                      ]}
                      height={310}
                      format={(v) => fmtCompact(v)}
                    />
                  </div>
                ) : (
                  <EmptyState
                    icon={<ShoppingBag className="size-5" />}
                    title="No daily trend points"
                    body="Add orders or expenses to visualize daily revenue vs net profit."
                  />
                )}
              </Card>
            </div>

            {/* SKU-wise Profit / Loss Table */}
            <Card className="overflow-hidden">
              <CardHeader
                title="SKU-Wise Profit & Loss Breakdown"
                subtitle="Per-SKU performance before business-wide ad spend and fixed overhead"
                action={
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => navigate('products')}>
                      Manage COGS <ArrowRight className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => navigate('orders')}>
                      Manage Orders <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                }
              />

              {data && data.skuBreakdown.length === 0 ? (
                <EmptyState
                  icon={<Package className="size-5" />}
                  title="No orders found in this date range"
                  body="Import a Steadfast, Pathao, or RedX CSV or log an order to see SKU-level profitability."
                  action={
                    <Button variant="primary" onClick={() => navigate('orders')}>
                      Go to Orders & Reconciliation
                    </Button>
                  }
                />
              ) : (
                <div className="scroll-thin overflow-x-auto">
                  <table className="w-full min-w-[820px] text-left text-body">
                    <thead>
                      <tr className="border-y border-line bg-white/[0.015] text-meta text-subtle">
                        <th className="px-5 py-3 font-medium">Product / SKU</th>
                        <th className="px-3 py-3 text-right font-medium">Delivered</th>
                        <th className="px-3 py-3 text-right font-medium">Returned</th>
                        <th className="px-3 py-3 text-right font-medium">Return Rate</th>
                        <th className="px-3 py-3 text-right font-medium">Revenue</th>
                        <th className="px-3 py-3 text-right font-medium">COGS & Pkg</th>
                        <th className="px-3 py-3 text-right font-medium">Courier & Return Cost</th>
                        <th className="px-3 py-3 text-right font-medium">Net Contribution</th>
                        <th className="px-5 py-3 text-right font-medium">Margin %</th>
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
