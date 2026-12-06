import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { Logo } from '../components/ui'
import { LanguageToggle } from '../components/LanguageToggle'
import { useApp } from '../store'
import { useTranslation } from '../lib/i18n'

export function Privacy() {
  const { navigate } = useApp()
  const { t } = useTranslation()

  return (
    <div className="min-h-screen bg-tm-bg text-tm-text antialiased">
      <header className="border-b border-tm-border/80 bg-tm-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <button type="button" onClick={() => navigate('landing')} className="text-left">
            <Logo size="md" />
          </button>
          <div className="flex items-center gap-2">
            <LanguageToggle size="sm" />
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-tm-border bg-tm-card px-3 py-1.5 text-xs font-medium text-tm-muted hover:text-tm-text transition-colors"
            >
              <ArrowLeft className="size-3.5" /> {t('privacy.backToHome')}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-tm-success/30 bg-tm-success/10 px-3 py-1 text-xs font-medium text-tm-success">
          <ShieldCheck className="size-3.5" /> {t('privacy.badge')}
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-tm-text sm:text-4xl">
          {t('privacy.title')}
        </h1>
        <p className="mt-2 text-sm text-tm-muted">{t('privacy.lastUpdated')}</p>

        <div className="mt-8 space-y-6 rounded-2xl border border-tm-border bg-tm-card p-6 sm:p-8 text-sm leading-relaxed text-tm-muted">
          <section>
            <h2 className="text-base font-semibold text-tm-text">{t('privacy.s1Title')}</h2>
            <p className="mt-2">{t('privacy.s1Body')}</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-tm-text">{t('privacy.s2Title')}</h2>
            <p className="mt-2">{t('privacy.s2Body')}</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-tm-text">{t('privacy.s3Title')}</h2>
            <p className="mt-2">{t('privacy.s3Body')}</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-tm-text">{t('privacy.s4Title')}</h2>
            <p className="mt-2">{t('privacy.s4Body')}</p>
          </section>
        </div>
      </main>
    </div>
  )
}
