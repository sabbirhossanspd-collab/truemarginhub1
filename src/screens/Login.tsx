import { useEffect, useState } from 'react'
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google'
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Store, User } from 'lucide-react'
import { Button, Logo, Segmented, TextField, cx } from '../components/ui'
import { Sparkline } from '../components/charts'
import { authApi } from '../lib/api'
import { trackSignup } from '../lib/tracking'
import { useApp } from '../store'

const waterfall = [
  { label: 'Gross revenue', value: '100%', from: 0, to: 100, color: '#F4F6FC', op: 0.92 },
  { label: 'COGS & Pkg', value: '−43%', from: 57, to: 100, color: '#929DB0', op: 0.35 },
  { label: 'Courier & COD', value: '−9%', from: 48, to: 57, color: '#929DB0', op: 0.35 },
  { label: 'Meta Ad Spend', value: '−13%', from: 35, to: 48, color: '#929DB0', op: 0.35 },
  { label: 'Return Loss', value: '−7%', from: 28, to: 35, color: '#F16B75', op: 0.6 },
  { label: 'True margin', value: '28%', from: 0, to: 28, color: '#4E9BFF', op: 1 },
]

function BrandVisual() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="relative mx-auto w-full max-w-[600px]">
      <div className="relative rounded-panel border border-white/[0.07] bg-[#131B29]/80 p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)]">
        <span className="hairline-top absolute inset-x-12 top-0 h-px" />
        <div className="flex items-start justify-between">
          <div>
            <div className="text-micro font-medium tracking-[0.08em] text-subtle uppercase">True Net Margin Waterfall</div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-[28px] font-semibold tracking-[-0.03em] text-fg tabular">Delivered − Costs</span>
            </div>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-blue/25 bg-blue/10 px-2.5 py-1 text-micro font-medium text-blue">
            <span className="size-1.5 animate-pulse rounded-full bg-blue" /> F-commerce V1
          </span>
        </div>
        <div className="mt-6 space-y-2.5">
          {waterfall.map((w, i) => (
            <div key={w.label} className="grid grid-cols-[112px_1fr_64px] items-center gap-3">
              <span className={cx('truncate text-meta', i === waterfall.length - 1 ? 'font-medium text-fg' : 'text-muted')}>{w.label}</span>
              <div className="relative h-[18px]">
                <div className="absolute inset-y-[8px] right-0 left-0 border-t border-dashed border-white/[0.05]" />
                <div
                  className="absolute inset-y-0 rounded-[5px] transition-all duration-[900ms] ease-out"
                  style={{
                    left: `${w.from}%`,
                    width: ready ? `${w.to - w.from}%` : '0%',
                    background: w.color,
                    opacity: w.op,
                    transitionDelay: `${i * 90}ms`,
                  }}
                />
              </div>
              <span className={cx('text-right text-meta tabular', i === waterfall.length - 1 ? 'font-semibold text-blue' : 'text-muted')}>{w.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute -top-8 -right-4 hidden w-[210px] animate-rise rounded-card border border-white/[0.08] bg-elevated/95 p-3.5 shadow-pop xl:block">
        <div className="flex items-center justify-between text-micro text-subtle">
          <span className="font-medium tracking-[0.08em] uppercase">Courier CSV Sync</span>
          <span className="text-blue">Ready</span>
        </div>
        <div className="mt-1.5 flex items-end justify-between">
          <span className="text-[15px] font-semibold tracking-tight text-fg">Steadfast · Pathao · RedX</span>
          <Sparkline data={[84, 85, 86, 87, 88, 90]} color="#4E9BFF" width={54} height={24} />
        </div>
      </div>
    </div>
  )
}

type Mode = 'Sign in' | 'Create account'

export function Login() {
  const { loginSession, navigate, toast } = useApp()
  const [mode, setMode] = useState<Mode>(() =>
    window.location.hash.includes('mode=signup') || window.location.pathname === '/register'
      ? 'Create account'
      : 'Sign in',
  )
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const signup = mode === 'Create account'

  const handleGoogleSuccess = async (credResponse: CredentialResponse) => {
    if (!credResponse.credential) {
      setError('Google sign-in did not return a valid credential.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const res = await authApi.google(credResponse.credential)
      trackSignup('google')
      toast({
        title: `Welcome, ${res.user.businessName}!`,
        body: `Signed in with Google (${res.user.email})`,
      })
      loginSession(res.token, res.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = signup
        ? await authApi.register({ name, businessName, email, password })
        : await authApi.login({ email, password })

      if (signup) trackSignup('email')
      toast({
        title: signup ? `Welcome, ${res.user.businessName}!` : 'Signed in',
        body: `Logged in as ${res.user.email}`,
      })
      loginSession(res.token, res.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1.15fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden border-r border-line bg-[#0F1522] lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_30%_40%,rgba(117,103,248,.2),transparent_70%),radial-gradient(45%_40%_at_85%_85%,rgba(78,155,255,.12),transparent_70%)]" />
        <div className="relative flex flex-1 flex-col px-12 py-10 xl:px-16">
          <div className="flex items-center justify-between gap-4">
            <button type="button" onClick={() => navigate('landing')} className="text-left">
              <Logo size="lg" />
            </button>
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="text-meta font-medium text-muted hover:text-fg transition-colors"
            >
              ← Back to home
            </button>
          </div>
          <div className="mt-16 max-w-[520px] xl:mt-20">
            <div className="text-meta font-medium tracking-[0.12em] text-primary-hi uppercase">TrueMarginHub V1 · Bangladesh F-Commerce</div>
            <h1 className="mt-4 text-[34px] leading-[1.1] font-semibold tracking-[-0.035em] text-fg xl:text-display">
              Know your true margin
              <br />
              <span className="text-muted">on every order you ship.</span>
            </h1>
            <p className="mt-5 max-w-[440px] text-[15px] leading-relaxed text-muted">
              Reconcile Steadfast, Pathao, and RedX CSV exports against product COGS, packaging, return losses, and daily Meta ad spend.
            </p>
          </div>
          <div className="flex flex-1 items-center py-16">
            <BrandVisual />
          </div>
          <div className="flex items-center gap-8 border-t border-line pt-6 text-meta text-muted">
            <span>1 Account = 1 Business</span>
            <span>BDT (৳) Unit Economics</span>
            <span>SQLite / Prisma Persisted</span>
          </div>
        </div>
      </section>

      {/* Form panel */}
      <section className="relative flex flex-col bg-[radial-gradient(60%_40%_at_50%_0%,rgba(117,103,248,.07),transparent_70%)] px-5 py-8 sm:px-12 xl:px-16">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => navigate('landing')} className="lg:hidden text-left">
            <Logo size="sm" />
          </button>
          <span className="ml-auto text-meta text-muted">
            {signup ? 'Have an account?' : 'New seller?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(signup ? 'Sign in' : 'Create account')
                setError(null)
              }}
              className="font-medium text-fg underline decoration-line underline-offset-4 hover:decoration-primary"
            >
              {signup ? 'Sign in' : 'Create account'}
            </button>
          </span>
        </div>

        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10">
          <div className="relative rounded-panel border border-line bg-surface p-6 shadow-raised sm:p-8">
            <span className="hairline-top absolute inset-x-10 top-0 h-px" />
            <Segmented
              size="md"
              options={['Sign in', 'Create account'] as const}
              value={mode}
              onChange={(m) => {
                setMode(m)
                setError(null)
              }}
            />
            <h2 className="mt-7 text-[26px] font-semibold tracking-[-0.03em] text-fg">
              {signup ? 'Create your business account' : 'Welcome back'}
            </h2>
            <p className="mt-2 text-[14px] text-muted">
              {signup ? 'Set up your F-commerce store workspace in seconds.' : 'Sign in to view your live True Margin dashboard.'}
            </p>

            {error && (
              <div role="alert" className="mt-5 rounded-control border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-body text-danger">
                {error}
              </div>
            )}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              {signup && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TextField
                    label="Full name"
                    placeholder="Sabbir Karim"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    icon={<User className="size-4" />}
                  />
                  <TextField
                    label="Business name"
                    placeholder="Deshi Style Co."
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    icon={<Store className="size-4" />}
                  />
                </div>
              )}

              <TextField
                label="Email"
                type="email"
                placeholder="you@store.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={<Mail className="size-4" />}
                autoComplete="email"
              />

              <TextField
                label="Password"
                type={show ? 'text' : 'password'}
                required
                minLength={6}
                placeholder={signup ? 'At least 6 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={<Lock className="size-4" />}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="rounded-md p-1.5 text-subtle hover:text-fg"
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                }
              />

              <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
                {signup ? 'Create business account' : 'Sign in'} {!loading && <ArrowRight className="size-4" />}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-line" />
              <span className="text-micro uppercase tracking-wider text-subtle">or continue with</span>
              <div className="h-px flex-1 bg-line" />
            </div>

            <div className="flex justify-center overflow-hidden rounded-control">
              <GoogleLogin
                onSuccess={(res) => void handleGoogleSuccess(res)}
                onError={() => setError('Google Sign-In was cancelled or failed. Please try again.')}
                theme="filled_black"
                shape="rectangular"
                size="large"
                text="continue_with"
                width="360"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-micro text-subtle">
          <span>© 2026 TrueMarginHub</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" /> JWT Authenticated · Scoped per Business
          </span>
        </div>
      </section>
    </div>
  )
}
