import { useTranslation } from '../lib/i18n'
import { cx } from './ui'

interface LanguageToggleProps {
  size?: 'sm' | 'md'
  className?: string
}

/** Compact bilingual EN | বাং pill toggle for navbar and dashboard topbar. */
export function LanguageToggle({ size = 'sm', className }: LanguageToggleProps) {
  const { lang, setLang } = useTranslation()

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={cx(
        'inline-flex shrink-0 items-center rounded-lg border border-line bg-elevated p-0.5 select-none',
        size === 'sm' ? 'h-8 text-[11px]' : 'h-9 text-xs',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={cx(
          'rounded-md font-semibold tracking-tight transition-colors whitespace-nowrap',
          size === 'sm' ? 'px-2 py-1' : 'px-2.5 py-1',
          lang === 'en'
            ? 'bg-primary text-white shadow-xs'
            : 'text-muted hover:text-fg',
        )}
      >
        EN
      </button>
      <span className="mx-0.5 text-subtle select-none" aria-hidden="true">
        |
      </span>
      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={lang === 'bn'}
        className={cx(
          'font-bangla rounded-md font-semibold transition-colors whitespace-nowrap',
          size === 'sm' ? 'px-2 py-0.5' : 'px-2.5 py-1',
          lang === 'bn'
            ? 'bg-primary text-white shadow-xs'
            : 'text-muted hover:text-fg',
        )}
      >
        বাং
      </button>
    </div>
  )
}
