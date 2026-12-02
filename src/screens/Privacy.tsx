import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Logo } from '../components/ui'
import { useApp } from '../store'

export function Privacy() {
  const { navigate } = useApp()

  return (
    <div className="min-h-screen bg-tm-bg text-tm-text font-sans antialiased">
      <header className="border-b border-tm-border/80 bg-tm-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <button type="button" onClick={() => navigate('landing')} className="text-left">
            <Logo size="md" />
          </button>
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-tm-border bg-tm-card px-3 py-1.5 text-xs font-medium text-tm-muted hover:text-tm-text transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Back to Home
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-tm-success/30 bg-tm-success/10 px-3 py-1 text-xs font-medium text-tm-success">
          <ShieldCheck className="size-3.5" /> Merchant Data Protection
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-tm-text sm:text-4xl">
          Privacy Policy — TrueMarginHub
        </h1>
        <p className="mt-2 text-sm text-tm-muted">Last updated: December 2, 2026</p>

        <div className="mt-8 space-y-6 rounded-2xl border border-tm-border bg-tm-card p-6 sm:p-8 text-sm leading-relaxed text-tm-muted">
          <section>
            <h2 className="text-base font-semibold text-tm-text">1. Information We Collect</h2>
            <p className="mt-2">
              TrueMarginHub collects only the account details (name, business/store name, email address), product COGS records, order reconciliation data, expense entries, and courier API/webhook credentials you explicitly provide to calculate your net margin.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-tm-text">2. Google Sign-In Data</h2>
            <p className="mt-2">
              When you choose &ldquo;Continue with Google&rdquo;, we verify your Google ID token server-side to obtain your verified email address, name, and Google account identifier (`sub`) solely for authentication and workspace scoping.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-tm-text">3. Courier API Credentials &amp; Isolation</h2>
            <p className="mt-2">
              Steadfast, Pathao, RedX, and Paperfly API credentials are stored server-side, isolated strictly per business account (`userId`), and masked before any status summary is returned to the browser.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-tm-text">4. Data Retention &amp; Contact</h2>
            <p className="mt-2">
              Your financial and order records belong to your store. You may request account or data removal anytime via our official support page on Facebook.
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
