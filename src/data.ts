export type OrderStatus = 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned'
export type PaymentStatus = 'Paid' | 'COD' | 'Unpaid' | 'Refunded'
export type CourierId = 'pathao' | 'steadfast' | 'redx' | 'paperfly'
export type RiskLevel = 'Low' | 'Medium' | 'High'
export type RangeKey = 'Today' | '7D' | '30D'

export const statusColor: Record<OrderStatus, string> = {
  Pending: '#F4B860',
  Confirmed: '#7567F8',
  Processing: '#B5A8FF',
  Shipped: '#4E9BFF',
  Delivered: '#31C48D',
  Cancelled: '#F16B75',
  Returned: '#F2925C',
}

export const couriers: Record<CourierId, { name: string; color: string; mark: string }> = {
  pathao: { name: 'Pathao', color: '#EE3B43', mark: 'P' },
  steadfast: { name: 'Steadfast', color: '#2FBF8C', mark: 'S' },
  redx: { name: 'RedX', color: '#E3405F', mark: 'R' },
  paperfly: { name: 'Paperfly', color: '#4C8DF6', mark: 'Pf' },
}

export const ranges: Record<RangeKey, { label: string; apiParam: 'today' | '7d' | '30d'; span: string }> = {
  Today: { label: 'Today', apiParam: 'today', span: 'Today (00:00 – Now)' },
  '7D': { label: 'Last 7 days', apiParam: '7d', span: 'Last 7 days' },
  '30D': { label: 'Last 30 days', apiParam: '30d', span: 'Last 30 days' },
}

export const fmtBDT = (n: number) => {
  const sign = n < 0 ? '−' : ''
  return `${sign}৳${Math.round(Math.abs(n)).toLocaleString('en-IN')}`
}

export const fmtCompact = (n: number) => {
  const sign = n < 0 ? '−' : ''
  const abs = Math.abs(n)
  if (abs >= 10000000) return `${sign}৳${(abs / 10000000).toFixed(2)}Cr`
  if (abs >= 100000) return `${sign}৳${(abs / 100000).toFixed(abs >= 1000000 ? 1 : 2)}L`
  if (abs >= 1000) return `${sign}৳${(abs / 1000).toFixed(1)}K`
  return `${sign}৳${Math.round(abs)}`
}

export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0)
export const riskLevel = (r: number): RiskLevel => (r >= 65 ? 'High' : r >= 35 ? 'Medium' : 'Low')
