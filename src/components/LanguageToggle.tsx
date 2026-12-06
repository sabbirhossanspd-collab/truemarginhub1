import { useTranslation } from '../lib/i18n'
import { cx } from './ui'

interface LanguageToggleProps {
  size?: 'sm' | 'md'
  tone?: 'dark' | 'light'
  className?: string
}

/** Compact bilingual EN | বাং pill toggle for navbar and dashboard topbar. */
export function LanguageToggle({ size = 'sm', tone = 'dark', className }: LanguageToggleProps) {
  const { lang, setLang } = useTranslation()
  const isLight = tone === 'light'

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={cx(
        'inline-flex shrink-0 items-center p-0.5 select-none',
        isLight
          ? 'rounded-full border border-[#111111] bg-white'
          : 'rounded-lg border border-line bg-elevated',
        size === 'sm' ? 'h-8 text-[11px]' : 'h-9 text-xs',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={cx(
          'font-semibold tracking-tight transition-colors whitespace-nowrap',
          isLight ? 'rounded-full' : 'rounded-md',
          size === 'sm' ? 'px-2.5 py-1' : 'px-3 py-1',
          lang === 'en'
            ? isLight
              ? 'bg-[#111111] text-white'
              : 'bg-primary text-white shadow-xs'
            : isLight
              ? 'text-[#525866] hover:text-[#111111]'
              : 'text-muted hover:text-fg',
        )}
      >
        EN
      </button>
      <span className={cx('mx-0.5 select-none', isLight ? 'text-[#D1D5DB]' : 'text-subtle')} aria-hidden="true">
        |
      </span>
      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={lang === 'bn'}
        className={cx(
          'font-bangla font-semibold transition-colors whitespace-nowrap',
          isLight ? 'rounded-full' : 'rounded-md',
          size === 'sm' ? 'px-2.5 py-0.5' : 'px-3 py-1',
          lang === 'bn'
            ? isLight
              ? 'bg-[#111111] text-white'
              : 'bg-primary text-white shadow-xs'
            : isLight
              ? 'text-[#525866] hover:text-[#111111]'
              : 'text-muted hover:text-fg',
        )}
      >
        বাং
      </button>
    </div>
  )
}
