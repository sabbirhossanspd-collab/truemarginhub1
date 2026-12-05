import { useEffect, useRef } from 'react'
import { useApp, isAdminRoute } from '../store'
import { isValidGa4Id, isValidMetaPixelId, trackPageView } from '../lib/tracking'

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null
  if (!content) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/**
 * Syncs dynamic SEO metadata, robots rules, Meta Pixel (fbq), and GA4 (gtag.js)
 * across SPA navigation without arbitrary HTML/JS injection.
 */
export function TrackingScripts() {
  const { route, systemSettings } = useApp()

  const pixelId = (systemSettings.metaPixelId || import.meta.env.VITE_META_PIXEL_ID || '').trim()
  const ga4Id = (systemSettings.ga4MeasurementId || import.meta.env.VITE_GA4_ID || '').trim().toUpperCase()

  const validPixelId = isValidMetaPixelId(pixelId) ? pixelId : null
  const validGa4Id = isValidGa4Id(ga4Id) ? ga4Id : null

  const initializedPixelRef = useRef<string | null>(null)
  const initializedGa4Ref = useRef<string | null>(null)

  // Dynamic robots & SEO metadata updates from Admin SystemSettings
  useEffect(() => {
    const isPrivateOrAdmin =
      isAdminRoute(route) ||
      route === 'login' ||
      route === 'overview' ||
      route === 'products' ||
      route === 'orders' ||
      route === 'expenses'

    upsertMeta(
      'name',
      'robots',
      isPrivateOrAdmin ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1',
    )

    if (route === 'landing' && systemSettings.seoTitle) {
      document.title = systemSettings.seoTitle
      upsertMeta('property', 'og:title', systemSettings.seoTitle)
      upsertMeta('name', 'twitter:title', systemSettings.seoTitle)
    }
    if (systemSettings.seoDescription) {
      upsertMeta('name', 'description', systemSettings.seoDescription)
      upsertMeta('property', 'og:description', systemSettings.seoDescription)
      upsertMeta('name', 'twitter:description', systemSettings.seoDescription)
    }
    if (systemSettings.ogImageUrl) {
      upsertMeta('property', 'og:image', systemSettings.ogImageUrl)
      upsertMeta('name', 'twitter:image', systemSettings.ogImageUrl)
    }
    if (systemSettings.googleSiteVerification) {
      upsertMeta('name', 'google-site-verification', systemSettings.googleSiteVerification)
    }
    if (systemSettings.facebookDomainVerification) {
      upsertMeta('name', 'facebook-domain-verification', systemSettings.facebookDomainVerification)
    }
  }, [route, systemSettings])

  // Load Meta Pixel script safely once a valid numeric Pixel ID is configured
  useEffect(() => {
    if (!validPixelId || initializedPixelRef.current === validPixelId) return

    try {
      if (typeof window.fbq !== 'function') {
        const fbqShim = function (...args: unknown[]) {
          if (fbqShim.callMethod) {
            ;(fbqShim.callMethod as (...a: unknown[]) => void)(...args)
          } else {
            fbqShim.queue.push(args)
          }
        } as unknown as NonNullable<Window['fbq']> & { queue: unknown[] }
        fbqShim.queue = []
        fbqShim.loaded = true
        fbqShim.version = '2.0'
        window.fbq = fbqShim
        window._fbq = fbqShim

        const script = document.createElement('script')
        script.async = true
        script.src = 'https://connect.facebook.net/en_US/fbevents.js'
        document.head.appendChild(script)
      }

      window.fbq?.('init', validPixelId)
      window.fbq?.('track', 'PageView')
      initializedPixelRef.current = validPixelId
    } catch {
      // Ignore if blocked by privacy extensions
    }
  }, [validPixelId])

  // Load GA4 gtag.js safely once a valid Measurement ID (G-XXXX) is configured
  useEffect(() => {
    if (!validGa4Id || initializedGa4Ref.current === validGa4Id) return

    try {
      if (!document.getElementById('tmh-ga4-script')) {
        const script = document.createElement('script')
        script.id = 'tmh-ga4-script'
        script.async = true
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(validGa4Id)}`
        document.head.appendChild(script)
      }

      window.dataLayer = window.dataLayer || []
      if (typeof window.gtag !== 'function') {
        window.gtag = function gtag(...args: unknown[]) {
          window.dataLayer?.push(args)
        }
      }
      window.gtag('js', new Date())
      window.gtag('config', validGa4Id, { send_page_view: false })
      window.gtag('event', 'page_view', { page_path: window.location.hash || window.location.pathname })
      initializedGa4Ref.current = validGa4Id
    } catch {
      // Ignore if blocked by adblocker
    }
  }, [validGa4Id])

  // Track PageView on every client-side route change
  const lastTrackedRoute = useRef<string | null>(null)
  useEffect(() => {
    const key = `${route}:${validPixelId ?? ''}:${validGa4Id ?? ''}`
    if (lastTrackedRoute.current === key) return
    if (lastTrackedRoute.current !== null && (validPixelId || validGa4Id)) {
      trackPageView(window.location.hash || `/${route}`)
    }
    lastTrackedRoute.current = key
  }, [route, validPixelId, validGa4Id])

  if (!validPixelId) return null

  return (
    <noscript>
      <img
        height={1}
        width={1}
        style={{ display: 'none' }}
        alt=""
        src={`https://www.facebook.com/tr?id=${encodeURIComponent(validPixelId)}&ev=PageView&noscript=1`}
      />
    </noscript>
  )
}
