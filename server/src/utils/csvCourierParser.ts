export type NormalizedOrderStatus = 'PENDING' | 'DELIVERED' | 'RETURNED' | 'CANCELLED'

export interface MappedCourierOrder {
  orderNumber: string
  consignmentId: string | null
  trackingCode: string | null
  customerName: string
  customerPhone: string | null
  city: string | null
  sku: string
  productName: string
  quantity: number
  courier: string
  status: NormalizedOrderStatus
  codAmount: number
  courierFee: number
  codFee: number
  returnFee: number
  orderDate: Date
}

/** Parse raw CSV text into header-keyed string records, handling quoted commas. */
export function parseCsvText(csv: string): Record<string, string>[] {
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentVal = ''
  let inQuotes = false

  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i]
    const next = csv[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentVal += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        currentVal += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      currentRow.push(currentVal.trim())
      currentVal = ''
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') i++
      currentRow.push(currentVal.trim())
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow)
      }
      currentRow = []
      currentVal = ''
    } else {
      currentVal += ch
    }
  }

  if (currentVal.length > 0 || currentRow.length > 0) {
    currentRow.push(currentVal.trim())
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow)
    }
  }

  if (rows.length < 2) return []

  const headers = rows[0]
  return rows.slice(1).map((cells) => {
    const record: Record<string, string> = {}
    headers.forEach((h, idx) => {
      if (h) record[h] = cells[idx] ?? ''
    })
    return record
  })
}

function normalizeKey(k: string): string {
  return k.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function pickField(row: Record<string, unknown>, candidates: string[]): string {
  const index = new Map<string, string>()
  for (const [k, v] of Object.entries(row)) {
    if (v !== undefined && v !== null) {
      index.set(normalizeKey(k), String(v).trim())
    }
  }
  for (const cand of candidates) {
    const val = index.get(normalizeKey(cand))
    if (val !== undefined && val !== '') return val
  }
  return ''
}

function parseNumber(val: string, fallback = 0): number {
  if (!val) return fallback
  const cleaned = val.replace(/[৳,\sBDT]/gi, '')
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : fallback
}

function parseDate(val: string): Date {
  if (!val) return new Date()
  const d = new Date(val)
  return Number.isNaN(d.getTime()) ? new Date() : d
}

export function normalizeOrderStatus(raw?: string): NormalizedOrderStatus {
  const s = (raw || '').trim().toLowerCase()
  if (!s) return 'PENDING'
  if (s.includes('deliver') && !s.includes('fail') && !s.includes('not')) return 'DELIVERED'
  if (s.includes('return') || s.includes('fail') || s.includes('rto')) return 'RETURNED'
  if (s.includes('cancel')) return 'CANCELLED'
  return 'PENDING'
}

export function normalizeCourierName(raw?: string, row?: Record<string, unknown>): string {
  const v = (raw || '').trim().toLowerCase()
  if (v.includes('steadfast') || v === 'sf') return 'Steadfast'
  if (v.includes('pathao')) return 'Pathao'
  if (v.includes('redx')) return 'RedX'
  if (v.includes('paperfly') || v === 'pf') return 'Paperfly'
  if (v) return raw!.trim()

  if (row) {
    const keys = Object.keys(row).map(normalizeKey).join(' ')
    const tracking = pickField(row, ['tracking_code', 'trackingCode', 'consignment_id']).toUpperCase()
    if (tracking.startsWith('SFC') || keys.includes('consignmentid')) return 'Steadfast'
    if (tracking.startsWith('PTH') || keys.includes('merchantorderid')) return 'Pathao'
    if (tracking.startsWith('RDX') || keys.includes('redx')) return 'RedX'
  }

  return 'Manual'
}

/** Maps a Steadfast, Pathao, RedX, or generic JSON row into our Order schema shape. */
export function mapCourierRow(row: Record<string, unknown>, courierHint?: string): MappedCourierOrder | null {
  const orderNumber = pickField(row, [
    'orderId',
    'orderNumber',
    'order_id',
    'merchant_order_id',
    'invoice',
    'invoice_id',
    'consignment_id',
    'tracking_code',
    'id',
  ])
  if (!orderNumber) return null

  const consignmentId =
    pickField(row, ['consignmentId', 'consignment_id', 'cid']) || null

  const trackingCode =
    pickField(row, ['trackingCode', 'tracking_code', 'parcel_id', 'consignment_id']) || null

  const customerName =
    pickField(row, ['customerName', 'customer_name', 'recipient_name', 'customer', 'name']) ||
    'F-commerce Customer'

  const customerPhone =
    pickField(row, ['customerPhone', 'customer_phone', 'recipient_phone', 'phone', 'mobile']) || null

  const city =
    pickField(row, ['city', 'recipient_city', 'zone', 'area', 'recipient_address', 'address']) || null

  const sku = (
    pickField(row, ['sku', 'product_sku', 'item_sku', 'product_code']) || 'UNMATCHED-SKU'
  ).toUpperCase()

  const productName =
    pickField(row, ['productName', 'product_name', 'product', 'item_description', 'description', 'note']) ||
    sku

  const quantity = Math.max(1, Math.round(parseNumber(pickField(row, ['quantity', 'qty', 'item_quantity']), 1)))

  const codAmount = parseNumber(
    pickField(row, [
      'codAmount',
      'cod_amount',
      'amount_to_collect',
      'collectable_amount',
      'cash_collection',
      'total_amount',
      'amount',
      'cod',
    ]),
    0,
  )

  const courierFee = parseNumber(
    pickField(row, ['courierFee', 'courier_fee', 'delivery_charge', 'delivery_fee', 'charge']),
    0,
  )

  const codFee = parseNumber(
    pickField(row, ['codFee', 'cod_fee', 'cod_charge']),
    0,
  )

  const returnFee = parseNumber(
    pickField(row, ['returnFee', 'return_fee', 'return_charge']),
    0,
  )

  const status = normalizeOrderStatus(
    pickField(row, ['status', 'delivery_status', 'parcel_status']),
  )

  const courier = normalizeCourierName(
    pickField(row, ['courierName', 'courier_name', 'courier']) || courierHint,
    row,
  )

  const orderDate = parseDate(
    pickField(row, ['orderDate', 'order_date', 'created_at', 'date']),
  )

  return {
    orderNumber,
    consignmentId,
    trackingCode,
    customerName,
    customerPhone,
    city,
    sku,
    productName,
    quantity,
    courier,
    status,
    codAmount,
    courierFee,
    codFee,
    returnFee,
    orderDate,
  }
}
