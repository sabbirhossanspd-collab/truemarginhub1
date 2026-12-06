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
        'inline-flex shrink-0 items-center rounded-full border border-white/12 bg-[#141928] p-0.5 select-none',
        size === 'sm' ? 'h-8 text-[11px]' : 'h-9 text-xs',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={cx(
          'rounded-full font-semibold tracking-tight transition-all duration-150 whitespace-nowrap',
          size === 'sm' ? 'px-2.5 py-1' : 'px-3 py-1',
          lang === 'en'
            ? 'bg-gradient-to-r from-[#6366F1] to-[#7C6CF6] text-white shadow-[0_0_14px_rgba(99,102,241,0.35)]'
            : 'text-[#94A3B8] hover:text-[#F8FAFC]',
        )}
      >
        EN
      </button>
      <span className="mx-0.5 text-white/20 select-none" aria-hidden="true">
        |
      </span>
      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={lang === 'bn'}
        className={cx(
          'font-bangla rounded-full font-semibold transition-all duration-150 whitespace-nowrap',
          size === 'sm' ? 'px-2.5 py-0.5' : 'px-3 py-1',
          lang === 'bn'
            ? 'bg-gradient-to-r from-[#6366F1] to-[#7C6CF6] text-white shadow-[0_0_14px_rgba(99,102,241,0.35)]'
            : 'text-[#94A3B8] hover:text-[#F8FAFC]',
        )}
      >
        বাং
      </button>
    </div>
  )
}
