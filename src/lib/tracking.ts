// Safe analytics & Meta Pixel tracking helpers (resilient to adblockers / blocked scripts)

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string }
    _fbq?: unknown
    gtag?: (...args: unknown[]) => void
    dataLayer?: unknown[]
  }
}

export function isValidMetaPixelId(id: string | null | undefined): boolean {
  if (!id) return false
  return /^\d{5,25}$/.test(id.trim())
}

export function isValidGa4Id(id: string | null | undefined): boolean {
  if (!id) return false
  return /^(G|AW|GT)-[A-Z0-9]{4,20}$/i.test(id.trim())
}

function safeFbq(...args: unknown[]): void {
  try {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      window.fbq(...args)
    }
  } catch {
    // Ignore errors from privacy extensions / adblockers
  }
}

function safeGtag(...args: unknown[]): void {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag(...args)
    }
  } catch {
    // Ignore errors from blocked analytics
  }
}

export function trackPageView(path?: string): void {
  safeFbq('track', 'PageView')
  if (path) {
    safeGtag('event', 'page_view', { page_path: path })
  }
}

export function trackSignup(method: 'email' | 'google'): void {
  safeFbq('track', 'CompleteRegistration', { content_name: method })
  safeGtag('event', 'sign_up', { method })
}

export function trackCsvUpload(courier: string, rowCount: number): void {
  safeFbq('trackCustom', 'CSVUploaded', { courier, row_count: rowCount })
  safeGtag('event', 'csv_upload', { courier, row_count: rowCount })
}

export function trackCourierConnect(provider: string): void {
  safeFbq('track', 'Lead', { content_name: provider })
  safeGtag('event', 'courier_connect', { provider })
}

export function trackCustomEvent(eventName: string, params?: Record<string, unknown>): void {
  safeFbq('trackCustom', eventName, params || {})
  safeGtag('event', eventName, params || {})
}
