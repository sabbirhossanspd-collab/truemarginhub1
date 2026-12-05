import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Link2,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  Upload,
} from 'lucide-react'
import { Badge, Button, Card, CardHeader, EmptyState, MetricCard, Skeleton, TextField, cx } from '../components/ui'
import { MenuDivider, MenuItem, MenuLabel, Modal, Popover } from '../components/overlay'
import { CourierIntegrationsModal } from '../components/CourierIntegrationsModal'
import { PageHeader } from '../components/Shell'
import { useApp } from '../store'
import { fmtBDT } from '../data'
import { trackCsvUpload } from '../lib/tracking'
import {
  integrationsApi,
  ordersApi,
  productsApi,
  type BackendOrderStatus,
  type CourierProviderKey,
  type CourierProviderStatus,
  type OrderRecord,
  type ProductRecord,
  type SteadfastStatusResponse,
} from '../lib/api'

const STATUS_BADGE: Record<BackendOrderStatus, { color: string; label: string }> = {
  PENDING: { color: '#F4B860', label: 'Pending' },
  DELIVERED: { color: '#31C48D', label: 'Delivered' },
  RETURNED: { color: '#F16B75', label: 'Returned' },
  CANCELLED: { color: '#929DB0', label: 'Cancelled' },
}

type SampleCourier = 'Steadfast' | 'Pathao' | 'RedX'

function buildSampleCsv(courier: SampleCourier): string {
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)

  if (courier === 'Pathao') {
    return [
      'Merchant Order ID,Consignment ID,Recipient Name,Recipient Phone,Recipient City,SKU,Quantity,Amount to Collect,Delivery Fee,COD Fee,Return Fee,Delivery Status,Created At',
      `PTH-9101,PTH-88214501,Lamia Haque,01822674105,Dhaka,SAR-TL-021,1,6510,70,65,0,Delivered,${today}`,
      `PTH-9102,PTH-88214502,Rafiq Uddin,01745209318,Khulna,WCH-S2-BLK,1,4950,120,0,120,Returned,${yesterday}`,
      `PTH-9103,PTH-88214503,Ayesha Siddiqua,01844908213,Dhaka,AUD-NC-PRO,2,8220,80,82,0,Delivered,${today}`,
    ].join('\n')
  }

  if (courier === 'RedX') {
    return [
      'Order ID,Tracking Code,Customer Name,Phone,Area,SKU,Qty,Cash Collection,Delivery Charge,COD Charge,Return Charge,Parcel Status,Order Date',
      `RDX-4101,RDX-7720911,Farhana Akter,01556332190,Sylhet,BAG-LX-004,1,3370,110,34,0,Delivered,${today}`,
      `RDX-4102,RDX-7720912,Kamrul Islam,01611552093,Bogura,PNJ-CT-XL,1,2280,130,0,130,Returned,${yesterday}`,
      `RDX-4103,RDX-7720913,Priya Saha,01733902117,Dhaka,SAR-TL-021,1,6510,75,65,0,Delivered,${today}`,
    ].join('\n')
  }

  return [
    'Invoice,Consignment ID,Recipient Name,Phone,Address,SKU,Quantity,COD Amount,Delivery Charge,COD Fee,Return Charge,Status,Order Date',
    `SFC-5001,9940121,Nusrat Jahan,01712438921,Dhanmondi Dhaka,SAR-TL-021,1,6510,70,65,0,Delivered,${today}`,
    `SFC-5002,9940122,Mehedi Hasan,01722650418,Sonadanga Khulna,SAR-TL-021,1,6510,120,0,120,Returned,${yesterday}`,
    `SFC-5003,9940123,Tanvir Hasan,01819207744,Agrabad Chattogram,AUD-NC-PRO,2,8220,110,82,0,Delivered,${today}`,
  ].join('\n')
}

function downloadCsvFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function Orders() {
  const { toast } = useApp()
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [products, setProducts] = useState<ProductRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<'ALL' | BackendOrderStatus>('ALL')
  const [searchQ, setSearchQ] = useState('')

  // Manual Add Order Modal
  const [addOpen, setAddOpen] = useState(false)
  const [savingOrder, setSavingOrder] = useState(false)
  const [orderError, setOrderError] = useState<string | null>(null)
  const [orderId, setOrderId] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')
  const [manualSku, setManualSku] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [courierName, setCourierName] = useState('Steadfast')
  const [consignmentIdInput, setConsignmentIdInput] = useState('')
  const [trackingCodeInput, setTrackingCodeInput] = useState('')
  const [status, setStatus] = useState<BackendOrderStatus>('DELIVERED')
  const [codAmount, setCodAmount] = useState('')
  const [courierFee, setCourierFee] = useState('70')
  const [codFee, setCodFee] = useState('0')
  const [returnFee, setReturnFee] = useState('0')
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().slice(0, 10))

  // CSV Import Modal
  const [csvOpen, setCsvOpen] = useState(false)
  const [csvCourier, setCsvCourier] = useState('Steadfast')
  const [csvText, setCsvText] = useState('')
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<{ imported: number; updated: number; skipped: number } | null>(null)

  // Courier Integrations & Sync
  const [integrationsOpen, setIntegrationsOpen] = useState(false)
  const [steadfastStatus, setSteadfastStatus] = useState<SteadfastStatusResponse | null>(null)
  const [courierStatuses, setCourierStatuses] = useState<Record<CourierProviderKey, CourierProviderStatus> | null>(null)
  const [syncingCourier, setSyncingCourier] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [ordRes, prodRes, sfRes, couriersRes] = await Promise.all([
        ordersApi.list(),
        productsApi.list(),
        integrationsApi.steadfast.getStatus().catch(() => null),
        integrationsApi.couriers.getStatus().catch(() => null),
      ])
      setOrders(ordRes.orders)
      setProducts(prodRes.products)
      if (sfRes) setSteadfastStatus(sfRes)
      if (couriersRes) setCourierStatuses(couriersRes.couriers)
    } catch (err) {
      toast({
        title: 'Failed to load orders',
        body: err instanceof Error ? err.message : 'Unknown error',
        tone: 'warning',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const term = searchQ.trim().toLowerCase()
    return orders.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false
      if (
        term &&
        !`${o.orderNumber} ${o.consignmentId ?? ''} ${o.trackingCode ?? ''} ${o.customerName} ${o.sku} ${o.productName} ${o.courier}`
          .toLowerCase()
          .includes(term)
      ) {
        return false
      }
      return true
    })
  }, [orders, statusFilter, searchQ])

  const deliveredCount = orders.filter((o) => o.status === 'DELIVERED').length
  const returnedCount = orders.filter((o) => o.status === 'RETURNED').length
  const pendingCount = orders.filter((o) => o.status === 'PENDING').length
  const closedCount = deliveredCount + returnedCount
  const returnRate = closedCount > 0 ? ((returnedCount / closedCount) * 100).toFixed(1) : '0.0'

  const handleSelectProduct = (pid: string) => {
    setSelectedProductId(pid)
    const p = products.find((x) => x.id === pid)
    if (p) {
      setManualSku(p.sku)
      const qty = Math.max(1, Number(quantity) || 1)
      setCodAmount(String(p.sellingPrice * qty))
    }
  }

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setOrderError(null)
    setSavingOrder(true)
    try {
      const res = await ordersApi.create({
        orderId: orderId.trim() || undefined,
        productId: selectedProductId || undefined,
        sku: manualSku.trim() || undefined,
        customerName: customerName.trim() || 'F-commerce Customer',
        customerPhone: customerPhone.trim() || undefined,
        quantity: Math.max(1, Number(quantity) || 1),
        codAmount: Number(codAmount || 0),
        courierFee: Number(courierFee || 0),
        codFee: Number(codFee || 0),
        returnFee: Number(returnFee || 0),
        status,
        courierName,
        consignmentId: consignmentIdInput.trim() || undefined,
        trackingCode: trackingCodeInput.trim() || undefined,
        orderDate,
      })
      setOrders((prev) => [res.order, ...prev])
      setAddOpen(false)
      setOrderId('')
      setCustomerName('')
      setCustomerPhone('')
      setConsignmentIdInput('')
      setTrackingCodeInput('')
      toast({ title: 'Order created', body: `#${res.order.orderNumber} saved.` })
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Failed to create order')
    } finally {
      setSavingOrder(false)
    }
  }

  const handleStatusChange = async (order: OrderRecord, nextStatus: BackendOrderStatus) => {
    try {
      const res = await ordersApi.update(order.id, { status: nextStatus })
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.order : o)))
      toast({ title: `Order #${order.orderNumber} updated`, body: `Status changed to ${nextStatus}` })
    } catch (err) {
      toast({
        title: 'Status update failed',
        body: err instanceof Error ? err.message : 'Unknown error',
        tone: 'warning',
      })
    }
  }

  const handleCsvFile = async (file: File | undefined) => {
    if (!file) return
    const text = await file.text()
    setCsvText(text)
    setImportResult(null)
  }

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!csvText.trim()) return
    setImporting(true)
    try {
      const res = await ordersApi.importCsv({
        courier: csvCourier === 'Auto' ? undefined : csvCourier,
        csv: csvText,
      })
      setImportResult({ imported: res.imported, updated: res.updated, skipped: res.skipped })
      trackCsvUpload(csvCourier, res.totalProcessed)
      toast({
        title: 'CSV Reconciliation Complete',
        body: `Imported ${res.imported} new, updated ${res.updated} existing orders.`,
      })
      await load()
    } catch (err) {
      toast({
        title: 'CSV import failed',
        body: err instanceof Error ? err.message : 'Check CSV format',
        tone: 'warning',
      })
    } finally {
      setImporting(false)
    }
  }

  const connectedCouriersCount =
    (steadfastStatus?.connected ? 1 : 0) +
    (['PATHAO', 'REDX', 'PAPERFLY'] as const).filter((p) => courierStatuses?.[p]?.isConnected).length

  const handleSyncTarget = async (target: 'ALL' | 'STEADFAST' | CourierProviderKey) => {
    const labels: Record<'STEADFAST' | CourierProviderKey, string> = {
      STEADFAST: 'Steadfast',
      PATHAO: 'Pathao',
      REDX: 'RedX',
      PAPERFLY: 'Paperfly',
    }

    const targets: ('STEADFAST' | CourierProviderKey)[] =
      target === 'ALL'
        ? [
            ...(steadfastStatus?.connected ? (['STEADFAST'] as const) : []),
            ...(['PATHAO', 'REDX', 'PAPERFLY'] as const).filter((p) => courierStatuses?.[p]?.isConnected),
          ]
        : [target]

    if (targets.length === 0) {
      setIntegrationsOpen(true)
      toast({
        title: 'No courier API connected',
        body: 'Connect Steadfast, Pathao, RedX, or Paperfly first to sync pending orders.',
        tone: 'warning',
      })
      return
    }

    if (target !== 'ALL') {
      const isConnected =
        target === 'STEADFAST' ? Boolean(steadfastStatus?.connected) : Boolean(courierStatuses?.[target]?.isConnected)
      if (!isConnected) {
        setIntegrationsOpen(true)
        toast({
          title: `${labels[target]} not connected`,
          body: `Add your ${labels[target]} API credentials first.`,
          tone: 'warning',
        })
        return
      }
    }

    setSyncingCourier(target)
    try {
      const results = await Promise.all(
        targets.map(async (t) => {
          const res =
            t === 'STEADFAST'
              ? await integrationsApi.steadfast.sync()
              : await integrationsApi.couriers.sync(t)
          return { provider: t, ...res }
        }),
      )

      await load()

      const checked = results.reduce((sum, r) => sum + r.checked, 0)
      const updated = results.reduce((sum, r) => sum + r.updated, 0)
      const delivered = results.reduce((sum, r) => sum + r.deliveredUpdated, 0)
      const returned = results.reduce((sum, r) => sum + r.returnedUpdated, 0)
      const scopeLabel = target === 'ALL' ? `${targets.length} Courier(s)` : labels[target]

      toast({
        title: `${scopeLabel} Sync Complete`,
        body:
          updated > 0
            ? `Checked ${checked} pending orders: ${delivered} Delivered, ${returned} Returned.`
            : `Checked ${checked} pending orders — all up to date.`,
      })
    } catch (err) {
      toast({
        title: 'Courier sync failed',
        body: err instanceof Error ? err.message : 'Unable to reach courier API',
        tone: 'warning',
      })
    } finally {
      setSyncingCourier(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders & Courier Reconciliation"
        description="Connect Steadfast, Pathao, RedX & Paperfly APIs, import CSV exports, or log orders manually."
        meta={<Badge color="#7567F8">{orders.length} Orders</Badge>}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setIntegrationsOpen(true)}>
              <Link2 className="size-4" />
              <span>Courier Integrations</span>
              {connectedCouriersCount > 0 && (
                <Badge color="#10B981" className="ml-0.5">
                  {connectedCouriersCount}/4
                </Badge>
              )}
            </Button>

            <Popover
              align="right"
              width={240}
              trigger={({ toggle }) => (
                <Button variant="secondary" loading={syncingCourier !== null} onClick={toggle}>
                  <RefreshCw className={cx('size-4', syncingCourier !== null && 'animate-spin')} />
                  <span>Sync Couriers</span>
                  <ChevronDown className="size-3.5 text-subtle" />
                </Button>
              )}
            >
              {(close) => (
                <div>
                  <MenuLabel>Live Courier Status Sync</MenuLabel>
                  <MenuItem
                    icon={<RefreshCw className="size-4 text-primary-hi" />}
                    onClick={() => {
                      close()
                      void handleSyncTarget('ALL')
                    }}
                    hint={<span className="text-micro text-muted">{connectedCouriersCount} active</span>}
                  >
                    Sync All Connected
                  </MenuItem>
                  <MenuDivider />
                  {(
                    [
                      { key: 'STEADFAST', label: 'Steadfast', connected: Boolean(steadfastStatus?.connected) },
                      { key: 'PATHAO', label: 'Pathao', connected: Boolean(courierStatuses?.PATHAO?.isConnected) },
                      { key: 'REDX', label: 'RedX', connected: Boolean(courierStatuses?.REDX?.isConnected) },
                      { key: 'PAPERFLY', label: 'Paperfly', connected: Boolean(courierStatuses?.PAPERFLY?.isConnected) },
                    ] as const
                  ).map((item) => (
                    <MenuItem
                      key={item.key}
                      icon={<Truck className="size-4" />}
                      onClick={() => {
                        close()
                        void handleSyncTarget(item.key)
                      }}
                      hint={
                        <span className={cx('text-micro font-medium', item.connected ? 'text-success' : 'text-subtle')}>
                          {item.connected ? 'Connected' : 'Setup'}
                        </span>
                      }
                    >
                      {item.label}
                    </MenuItem>
                  ))}
                </div>
              )}
            </Popover>

            <Button
              variant="secondary"
              onClick={() => {
                setImportResult(null)
                setCsvOpen(true)
              }}
            >
              <Upload className="size-4" /> Import Courier CSV
            </Button>
            <Button variant="primary" onClick={() => setAddOpen(true)}>
              <Plus className="size-4" /> Add Order
            </Button>
          </div>
        }
      />

      {importResult && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-success/35 bg-success/10 px-4 py-3 text-body">
          <div className="flex items-center gap-2 text-success">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>
              Reconciled CSV: <b>{importResult.imported}</b> imported, <b>{importResult.updated}</b> updated,{' '}
              <b>{importResult.skipped}</b> skipped.
            </span>
          </div>
          <button onClick={() => setImportResult(null)} className="text-meta text-muted hover:text-fg">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Orders" icon={<ShoppingBag className="size-5" />} value={orders.length} foot="Synced in database" />
        <MetricCard label="Delivered" icon={<CheckCircle2 className="size-5" />} iconColor="#31C48D" value={deliveredCount} foot="Counted toward Gross Sales" />
        <MetricCard label="Pending / In Transit" icon={<Truck className="size-5" />} iconColor="#F4B860" value={pendingCount} foot="Awaiting delivery confirmation" />
        <MetricCard label="Returned" icon={<Truck className="size-5" />} iconColor="#F16B75" value={returnedCount} foot={`${returnRate}% return rate`} />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 bg-surface">
          <div className="relative min-w-[260px] max-w-sm flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
            <input
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search order ID, customer, SKU, courier…"
              className="h-9 w-full rounded-control border border-line bg-bg pr-4 pl-9 text-body text-fg placeholder:text-subtle focus:border-primary/60 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'PENDING', 'DELIVERED', 'RETURNED', 'CANCELLED'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cx(
                  'rounded-control px-3 py-1 text-meta font-medium transition',
                  statusFilter === st ? 'bg-primary text-white' : 'border border-line bg-elevated text-muted hover:text-fg',
                )}
              >
                {st === 'ALL' ? 'All' : STATUS_BADGE[st].label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileSpreadsheet className="size-5" />}
            title={orders.length === 0 ? 'No orders reconciled yet' : 'No matching orders'}
            body={
              orders.length === 0
                ? 'Upload a Steadfast, Pathao, or RedX CSV export or add an order manually.'
                : 'Try adjusting your search or status filter.'
            }
            action={
              orders.length === 0 && (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setCsvOpen(true)}>
                    <Upload className="size-4" /> Import CSV
                  </Button>
                  <Button variant="primary" onClick={() => setAddOpen(true)}>
                    <Plus className="size-4" /> Add Order
                  </Button>
                </div>
              )
            }
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-body">
              <thead>
                <tr className="border-b border-line bg-white/[0.015] text-meta text-subtle">
                  <th className="px-5 py-3 font-medium">Order ID</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Product / SKU</th>
                  <th className="px-3 py-3 font-medium">Courier</th>
                  <th className="px-3 py-3 text-right font-medium">COD Amount</th>
                  <th className="px-3 py-3 text-right font-medium">Courier + COD/Ret Fees</th>
                  <th className="px-5 py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {filtered.map((o) => {
                  const totalFees = o.courierFee + o.codFee + (o.status === 'RETURNED' ? o.returnFee : 0)
                  return (
                    <tr key={o.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-3.5 font-mono text-meta font-semibold text-fg">#{o.orderNumber}</td>
                      <td className="px-3 py-3.5 text-meta text-muted whitespace-nowrap">
                        {new Date(o.orderDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="font-medium text-fg">{o.customerName}</div>
                        {o.customerPhone && <div className="text-micro text-subtle">{o.customerPhone}</div>}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="text-fg truncate max-w-[200px]">
                          {o.productName} <span className="text-muted">×{o.quantity}</span>
                        </div>
                        <div className="font-mono text-micro text-subtle">{o.sku}</div>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="text-meta text-fg">{o.courier}</div>
                        {o.consignmentId && (
                          <div className="font-mono text-micro text-subtle">CID: {o.consignmentId}</div>
                        )}
                        {o.trackingCode && o.trackingCode !== o.consignmentId && (
                          <div className="font-mono text-micro text-subtle">Track: {o.trackingCode}</div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right font-semibold tabular text-fg">{fmtBDT(o.codAmount)}</td>
                      <td className="px-3 py-3.5 text-right tabular text-danger">{fmtBDT(totalFees)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <select
                          aria-label={`Status for order ${o.orderNumber}`}
                          value={o.status}
                          onChange={(e) => void handleStatusChange(o, e.target.value as BackendOrderStatus)}
                          className="h-8 rounded-control border border-line bg-elevated px-2.5 text-meta font-medium focus:border-primary/60 focus:outline-none"
                          style={{ color: STATUS_BADGE[o.status]?.color || '#F4F6FC' }}
                        >
                          <option value="PENDING">Pending</option>
                          <option value="DELIVERED">Delivered</option>
                          <option value="RETURNED">Returned</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Manual Add Order Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Order Manually"
        description="Link a product SKU to auto-calculate COGS & packaging cost."
        size="lg"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          {orderError && (
            <div className="rounded-control border border-danger/35 bg-danger/10 px-3 py-2 text-meta text-danger">
              {orderError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <TextField
              label="Order ID / Invoice"
              placeholder="e.g. TM-5010 (auto if empty)"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
            />
            <TextField
              label="Order Date"
              type="date"
              required
              value={orderDate}
              onChange={(e) => setOrderDate(e.target.value)}
            />
            <label className="block">
              <span className="mb-1.5 block text-meta font-medium text-muted">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BackendOrderStatus)}
                className="h-11 w-full rounded-control border border-line bg-bg/70 px-3 text-[14px] text-fg focus:border-primary/60 focus:outline-none"
              >
                <option value="DELIVERED">Delivered</option>
                <option value="PENDING">Pending</option>
                <option value="RETURNED">Returned</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Customer Name"
              placeholder="e.g. Lamia Haque"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <TextField
              label="Customer Phone"
              placeholder="+880 17..."
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-meta font-medium text-muted">Product (from Catalog)</span>
              <select
                value={selectedProductId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="h-11 w-full rounded-control border border-line bg-bg/70 px-3 text-[14px] text-fg focus:border-primary/60 focus:outline-none"
              >
                <option value="">-- Select Product or enter SKU manually --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — {fmtBDT(p.sellingPrice)}
                  </option>
                ))}
              </select>
            </label>
            <TextField
              label="SKU"
              placeholder="SAR-TL-021"
              value={manualSku}
              onChange={(e) => setManualSku(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <TextField
              label="Qty"
              type="number"
              min="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
            <label className="block">
              <span className="mb-1.5 block text-meta font-medium text-muted">Courier</span>
              <select
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                className="h-11 w-full rounded-control border border-line bg-bg/70 px-3 text-[14px] text-fg focus:border-primary/60 focus:outline-none"
              >
                <option value="Steadfast">Steadfast</option>
                <option value="Pathao">Pathao</option>
                <option value="RedX">RedX</option>
                <option value="Paperfly">Paperfly</option>
                <option value="Manual">Manual</option>
              </select>
            </label>
            <TextField
              label="Consignment ID (optional)"
              placeholder="e.g. 9940121 or PTH-123"
              value={consignmentIdInput}
              onChange={(e) => setConsignmentIdInput(e.target.value)}
            />
            <TextField
              label="Tracking Code (optional)"
              placeholder="e.g. RDX-456 or PF-789"
              value={trackingCodeInput}
              onChange={(e) => setTrackingCodeInput(e.target.value)}
            />
            <TextField
              label="COD Amount (৳)"
              type="number"
              min="0"
              step="0.01"
              required
              value={codAmount}
              onChange={(e) => setCodAmount(e.target.value)}
            />
            <TextField
              label="Courier Fee (৳)"
              type="number"
              min="0"
              step="0.01"
              value={courierFee}
              onChange={(e) => setCourierFee(e.target.value)}
            />
            <TextField
              label="COD / Return Fee"
              type="number"
              min="0"
              step="0.01"
              value={status === 'RETURNED' ? returnFee : codFee}
              onChange={(e) => (status === 'RETURNED' ? setReturnFee(e.target.value) : setCodFee(e.target.value))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingOrder}>
              Save Order
            </Button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        title="Import Courier CSV (Steadfast / Pathao / RedX)"
        description="Upload your courier export CSV. Existing order IDs are safely updated without creating duplicates."
        size="lg"
      >
        <form onSubmit={handleImportCsv} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-meta font-medium text-muted">Courier Format</span>
              <select
                value={csvCourier}
                onChange={(e) => setCsvCourier(e.target.value)}
                className="h-11 w-full rounded-control border border-line bg-bg/70 px-3 text-[14px] text-fg focus:border-primary/60 focus:outline-none"
              >
                <option value="Steadfast">Steadfast Courier</option>
                <option value="Pathao">Pathao Courier</option>
                <option value="RedX">RedX Logistics</option>
                <option value="Paperfly">Paperfly</option>
                <option value="Auto">Auto-detect from CSV columns</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-meta font-medium text-muted">Upload .csv File</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleCsvFile(e.target.files?.[0])}
                className="flex h-11 w-full items-center rounded-control border border-line bg-bg/70 px-3 py-2 text-meta text-muted file:mr-3 file:rounded file:border-0 file:bg-primary/20 file:px-2.5 file:py-1 file:text-micro file:font-medium file:text-primary-hi"
              />
            </label>
          </div>

          {/* Sample CSV Templates */}
          <div className="rounded-card border border-line bg-elevated/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-meta font-medium text-fg">Download Sample CSV Templates</div>
                <div className="text-micro text-muted">
                  Includes Delivered & Returned Bangladeshi F-commerce sample orders
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['Steadfast', 'Pathao', 'RedX'] as const).map((c) => (
                  <Button
                    key={c}
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const csv = buildSampleCsv(c)
                      downloadCsvFile(`${c.toLowerCase()}-sample.csv`, csv)
                      setCsvCourier(c)
                      setCsvText(csv)
                      toast({ title: `Downloaded ${c} sample CSV`, body: 'Also loaded into preview below.' })
                    }}
                  >
                    <Download className="size-3.5" /> {c}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-meta font-medium text-muted">CSV Data Preview / Paste</span>
              <button
                type="button"
                onClick={() => {
                  const target: SampleCourier = csvCourier === 'Pathao' || csvCourier === 'RedX' ? csvCourier : 'Steadfast'
                  setCsvText(buildSampleCsv(target))
                }}
                className="text-meta font-medium text-primary-hi hover:underline"
              >
                Load sample in preview
              </button>
            </div>
            <textarea
              rows={6}
              required
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="Paste CSV rows here or upload a .csv file above..."
              className="w-full rounded-control border border-line bg-bg p-3 font-mono text-[12px] text-fg focus:border-primary/60 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <Button type="button" variant="ghost" onClick={() => setCsvOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="primary" loading={importing} disabled={!csvText.trim()}>
              <Upload className="size-4" /> Reconcile & Import CSV
            </Button>
          </div>
        </form>
      </Modal>

      <CourierIntegrationsModal
        open={integrationsOpen}
        onClose={() => setIntegrationsOpen(false)}
        steadfastStatus={steadfastStatus}
        courierStatuses={courierStatuses}
        onSteadfastConnected={(next) => setSteadfastStatus(next)}
        onCourierConnected={(provider, next) =>
          setCourierStatuses((prev) => ({
            ...(prev ?? ({} as Record<CourierProviderKey, CourierProviderStatus>)),
            [provider]: next,
          }))
        }
      />
    </div>
  )
}
