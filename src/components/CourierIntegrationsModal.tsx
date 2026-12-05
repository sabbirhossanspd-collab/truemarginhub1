import { useState, type FormEvent } from 'react'
import { Check, CheckCircle2, Copy, KeyRound, Truck } from 'lucide-react'
import { Badge, Button, TextField } from './ui'
import { Modal } from './overlay'
import { useApp } from '../store'
import { fmtBDT } from '../data'
import { trackCourierConnect } from '../lib/tracking'
import {
  integrationsApi,
  type CourierProviderKey,
  type CourierProviderStatus,
  type SteadfastStatusResponse,
} from '../lib/api'

interface CourierIntegrationsModalProps {
  open: boolean
  onClose: () => void
  steadfastStatus: SteadfastStatusResponse | null
  courierStatuses: Record<CourierProviderKey, CourierProviderStatus> | null
  onSteadfastConnected: (next: SteadfastStatusResponse) => void
  onCourierConnected: (provider: CourierProviderKey, next: CourierProviderStatus) => void
}

function WebhookUrlBox({
  webhookUrl,
  placeholder,
  hint,
}: {
  webhookUrl: string | null | undefined
  placeholder: string
  hint: string
}) {
  const { toast } = useApp()
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!webhookUrl) return
    try {
      await navigator.clipboard.writeText(webhookUrl)
      setCopied(true)
      toast({ title: 'Webhook URL copied', body: hint })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({ title: 'Copy failed', body: 'Select and copy the URL manually.', tone: 'warning' })
    }
  }

  return (
    <div className="rounded-control border border-line bg-bg/60 p-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-micro font-semibold text-fg uppercase tracking-wider">Webhook URL</span>
        {webhookUrl && (
          <Button type="button" size="sm" variant="secondary" onClick={handleCopy}>
            {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        )}
      </div>
      <div className="rounded-control border border-line bg-bg px-2.5 py-1.5 font-mono text-[11px] text-fg break-all select-all">
        {webhookUrl || placeholder}
      </div>
      <p className="text-micro text-muted">{hint}</p>
    </div>
  )
}

export function CourierIntegrationsModal({
  open,
  onClose,
  steadfastStatus,
  courierStatuses,
  onSteadfastConnected,
  onCourierConnected,
}: CourierIntegrationsModalProps) {
  const { toast } = useApp()

  // Steadfast state
  const [sfApiKey, setSfApiKey] = useState('')
  const [sfSecretKey, setSfSecretKey] = useState('')
  const [sfSaving, setSfSaving] = useState(false)
  const [sfBalance, setSfBalance] = useState<number | null>(null)
  const [sfError, setSfError] = useState<string | null>(null)

  // Pathao state
  const [pathaoClientId, setPathaoClientId] = useState('')
  const [pathaoClientSecret, setPathaoClientSecret] = useState('')
  const [pathaoUsername, setPathaoUsername] = useState('')
  const [pathaoPassword, setPathaoPassword] = useState('')
  const [pathaoWebhookSecret, setPathaoWebhookSecret] = useState('')
  const [pathaoSaving, setPathaoSaving] = useState(false)
  const [pathaoError, setPathaoError] = useState<string | null>(null)

  // RedX state
  const [redxToken, setRedxToken] = useState('')
  const [redxSaving, setRedxSaving] = useState(false)
  const [redxError, setRedxError] = useState<string | null>(null)

  // Paperfly state
  const [pfUsername, setPfUsername] = useState('')
  const [pfPassword, setPfPassword] = useState('')
  const [pfApiKey, setPfApiKey] = useState('')
  const [pfSaving, setPfSaving] = useState(false)
  const [pfError, setPfError] = useState<string | null>(null)

  const pathaoStatus = courierStatuses?.PATHAO ?? null
  const redxStatus = courierStatuses?.REDX ?? null
  const paperflyStatus = courierStatuses?.PAPERFLY ?? null

  const handleSteadfastSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSfError(null)
    if (!sfApiKey.trim() || !sfSecretKey.trim()) {
      setSfError('Both API Key and Secret Key are required.')
      return
    }
    setSfSaving(true)
    try {
      const res = await integrationsApi.steadfast.connect({
        apiKey: sfApiKey.trim(),
        secretKey: sfSecretKey.trim(),
      })
      setSfBalance(res.currentBalance)
      onSteadfastConnected({
        connected: res.connected,
        maskedApiKey: res.maskedApiKey,
        hasSecretKey: true,
        webhookUrl: res.webhookUrl,
      })
      setSfSecretKey('')
      trackCourierConnect('Steadfast')
      toast({
        title: 'Steadfast Connected',
        body: `Verified live! Current balance: ${fmtBDT(res.currentBalance)}`,
      })
    } catch (err) {
      setSfError(err instanceof Error ? err.message : 'Failed to verify Steadfast credentials')
    } finally {
      setSfSaving(false)
    }
  }

  const handlePathaoSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setPathaoError(null)
    setPathaoSaving(true)
    try {
      const res = await integrationsApi.couriers.connect('PATHAO', {
        clientId: pathaoClientId.trim(),
        clientSecret: pathaoClientSecret.trim(),
        username: pathaoUsername.trim(),
        password: pathaoPassword,
        webhookSecret: pathaoWebhookSecret.trim() || undefined,
      })
      onCourierConnected('PATHAO', res)
      setPathaoClientSecret('')
      setPathaoPassword('')
      trackCourierConnect('Pathao')
      toast({ title: 'Pathao Connected', body: 'Pathao token verified & webhook URL ready.' })
    } catch (err) {
      setPathaoError(err instanceof Error ? err.message : 'Failed to connect Pathao')
    } finally {
      setPathaoSaving(false)
    }
  }

  const handleRedxSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setRedxError(null)
    setRedxSaving(true)
    try {
      const res = await integrationsApi.couriers.connect('REDX', {
        accessToken: redxToken.trim(),
      })
      onCourierConnected('REDX', res)
      setRedxToken('')
      trackCourierConnect('RedX')
      toast({ title: 'RedX Connected', body: 'RedX API access token verified & webhook URL ready.' })
    } catch (err) {
      setRedxError(err instanceof Error ? err.message : 'Failed to verify RedX access token')
    } finally {
      setRedxSaving(false)
    }
  }

  const handlePaperflySubmit = async (e: FormEvent) => {
    e.preventDefault()
    setPfError(null)
    setPfSaving(true)
    try {
      const res = await integrationsApi.couriers.connect('PAPERFLY', {
        username: pfUsername.trim(),
        password: pfPassword,
        apiKey: pfApiKey.trim(),
      })
      onCourierConnected('PAPERFLY', res)
      setPfPassword('')
      trackCourierConnect('Paperfly')
      toast({ title: 'Paperfly Connected', body: 'Paperfly credentials saved & webhook URL ready.' })
    } catch (err) {
      setPfError(err instanceof Error ? err.message : 'Failed to save Paperfly credentials')
    } finally {
      setPfSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Courier Integrations & Webhooks"
      description="Connect Steadfast, Pathao, RedX, and Paperfly to sync pending parcel statuses and update Delivered/Returned orders in real time."
      size="xl"
      footer={
        <Button type="button" variant="ghost" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        {/* Steadfast Card */}
        <section className="flex flex-col justify-between gap-3.5 rounded-card border border-line bg-white/[0.02] p-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-control bg-primary/15 text-primary-hi">
                  <KeyRound className="size-4" />
                </span>
                <div>
                  <h3 className="text-body font-semibold text-fg">Steadfast (Packzy)</h3>
                  <p className="text-micro text-muted">
                    {steadfastStatus?.maskedApiKey
                      ? `Key: ${steadfastStatus.maskedApiKey}`
                      : 'Balance check + order status sync'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {sfBalance !== null && (
                  <Badge color="#31C48D">{fmtBDT(sfBalance)}</Badge>
                )}
                <Badge color={steadfastStatus?.connected ? '#10B981' : '#94A3B8'}>
                  {steadfastStatus?.connected ? 'Connected' : 'Not Connected'}
                </Badge>
              </div>
            </div>

            <form onSubmit={handleSteadfastSubmit} className="space-y-2.5">
              {sfError && (
                <div className="rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-micro text-danger">
                  {sfError}
                </div>
              )}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <TextField
                  label="Api-Key"
                  required
                  placeholder="Packzy Api-Key"
                  value={sfApiKey}
                  onChange={(e) => setSfApiKey(e.target.value)}
                />
                <TextField
                  label="Secret-Key"
                  type="password"
                  required
                  placeholder={steadfastStatus?.hasSecretKey ? 'Enter to update' : 'Packzy Secret-Key'}
                  value={sfSecretKey}
                  onChange={(e) => setSfSecretKey(e.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" variant="primary" loading={sfSaving}>
                  <CheckCircle2 className="size-3.5" /> Verify & Connect
                </Button>
              </div>
            </form>
          </div>

          <WebhookUrlBox
            webhookUrl={steadfastStatus?.webhookUrl}
            placeholder="Connect Steadfast above to generate your unique Webhook URL."
            hint="Steadfast Portal → Settings → Webhook: enable delivery_status updates."
          />
        </section>

        {/* Pathao Card */}
        <section className="flex flex-col justify-between gap-3.5 rounded-card border border-line bg-white/[0.02] p-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-control bg-danger/15 text-danger">
                  <Truck className="size-4" />
                </span>
                <div>
                  <h3 className="text-body font-semibold text-fg">Pathao Courier</h3>
                  <p className="text-micro text-muted">
                    {pathaoStatus?.maskedCredentials?.username
                      ? `Merchant: ${String(pathaoStatus.maskedCredentials.username)}`
                      : 'Hermes OAuth token + instant webhooks'}
                  </p>
                </div>
              </div>
              <Badge color={pathaoStatus?.isConnected ? '#10B981' : '#94A3B8'}>
                {pathaoStatus?.isConnected ? 'Connected' : 'Not Connected'}
              </Badge>
            </div>

            <form onSubmit={handlePathaoSubmit} className="space-y-2.5">
              {pathaoError && (
                <div className="rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-micro text-danger">
                  {pathaoError}
                </div>
              )}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <TextField
                  label="Client ID"
                  required
                  placeholder="Pathao client_id"
                  value={pathaoClientId}
                  onChange={(e) => setPathaoClientId(e.target.value)}
                />
                <TextField
                  label="Client Secret"
                  type="password"
                  required
                  placeholder="Pathao client_secret"
                  value={pathaoClientSecret}
                  onChange={(e) => setPathaoClientSecret(e.target.value)}
                />
                <TextField
                  label="Username / Email"
                  required
                  placeholder="merchant@domain.com"
                  value={pathaoUsername}
                  onChange={(e) => setPathaoUsername(e.target.value)}
                />
                <TextField
                  label="Password"
                  type="password"
                  required
                  placeholder="Merchant password"
                  value={pathaoPassword}
                  onChange={(e) => setPathaoPassword(e.target.value)}
                />
              </div>
              <TextField
                label="Webhook Secret (Optional)"
                placeholder="Returned as X-Pathao-Merchant-Webhook-Integration-Secret"
                value={pathaoWebhookSecret}
                onChange={(e) => setPathaoWebhookSecret(e.target.value)}
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm" variant="primary" loading={pathaoSaving}>
                  <CheckCircle2 className="size-3.5" /> Verify & Connect
                </Button>
              </div>
            </form>
          </div>

          <WebhookUrlBox
            webhookUrl={pathaoStatus?.webhookUrl}
            placeholder="Connect Pathao above to generate your unique Webhook URL."
            hint="Pathao Merchant Portal → Developer API → Webhook URL (responds HTTP 202)."
          />
        </section>

        {/* RedX Card */}
        <section className="flex flex-col justify-between gap-3.5 rounded-card border border-line bg-white/[0.02] p-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-control bg-warning/15 text-warning">
                  <Truck className="size-4" />
                </span>
                <div>
                  <h3 className="text-body font-semibold text-fg">RedX Logistics</h3>
                  <p className="text-micro text-muted">
                    {redxStatus?.maskedCredentials?.accessToken
                      ? `Token: ${String(redxStatus.maskedCredentials.accessToken)}`
                      : 'OpenAPI token verification + parcel tracking'}
                  </p>
                </div>
              </div>
              <Badge color={redxStatus?.isConnected ? '#10B981' : '#94A3B8'}>
                {redxStatus?.isConnected ? 'Connected' : 'Not Connected'}
              </Badge>
            </div>

            <form onSubmit={handleRedxSubmit} className="space-y-2.5">
              {redxError && (
                <div className="rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-micro text-danger">
                  {redxError}
                </div>
              )}
              <TextField
                label="API Access Token"
                type="password"
                required
                placeholder="RedX JWT / API-ACCESS-TOKEN"
                value={redxToken}
                onChange={(e) => setRedxToken(e.target.value)}
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm" variant="primary" loading={redxSaving}>
                  <CheckCircle2 className="size-3.5" /> Verify & Connect
                </Button>
              </div>
            </form>
          </div>

          <WebhookUrlBox
            webhookUrl={redxStatus?.webhookUrl}
            placeholder="Connect RedX above to generate your unique Webhook URL."
            hint="Add this URL in RedX Developer Settings for live parcel status callbacks."
          />
        </section>

        {/* Paperfly Card */}
        <section className="flex flex-col justify-between gap-3.5 rounded-card border border-line bg-white/[0.02] p-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-control bg-info/15 text-blue">
                  <Truck className="size-4" />
                </span>
                <div>
                  <h3 className="text-body font-semibold text-fg">Paperfly</h3>
                  <p className="text-micro text-muted">
                    {paperflyStatus?.maskedCredentials?.username
                      ? `User: ${String(paperflyStatus.maskedCredentials.username)} (${String(paperflyStatus.maskedCredentials.apiKey ?? '')})`
                      : 'Merchant username, password & paperflykey'}
                  </p>
                </div>
              </div>
              <Badge color={paperflyStatus?.isConnected ? '#10B981' : '#94A3B8'}>
                {paperflyStatus?.isConnected ? 'Connected' : 'Not Connected'}
              </Badge>
            </div>

            <form onSubmit={handlePaperflySubmit} className="space-y-2.5">
              {pfError && (
                <div className="rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-micro text-danger">
                  {pfError}
                </div>
              )}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <TextField
                  label="Username"
                  required
                  placeholder="Paperfly username"
                  value={pfUsername}
                  onChange={(e) => setPfUsername(e.target.value)}
                />
                <TextField
                  label="Password"
                  type="password"
                  required
                  placeholder="Paperfly password"
                  value={pfPassword}
                  onChange={(e) => setPfPassword(e.target.value)}
                />
              </div>
              <TextField
                label="API Key (paperflykey)"
                type="password"
                required
                placeholder="Paperfly API Key"
                value={pfApiKey}
                onChange={(e) => setPfApiKey(e.target.value)}
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm" variant="primary" loading={pfSaving}>
                  <CheckCircle2 className="size-3.5" /> Verify & Connect
                </Button>
              </div>
            </form>
          </div>

          <WebhookUrlBox
            webhookUrl={paperflyStatus?.webhookUrl}
            placeholder="Connect Paperfly above to generate your unique Webhook URL."
            hint="Share this webhook callback URL with Paperfly support / merchant settings."
          />
        </section>
      </div>
    </Modal>
  )
}
