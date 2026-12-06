import {
  cloneElement,
  forwardRef,
  isValidElement,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'
import { Loader2 } from 'lucide-react'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const Spinner = ({ className }: { className?: string }) => (
  <Loader2 className={cx('size-4 animate-spin shrink-0', className)} />
)

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  href?: string
  asChild?: boolean
} & Pick<AnchorHTMLAttributes<HTMLAnchorElement>, 'target' | 'rel'>

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 select-none'

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-meta',
  md: 'h-9 px-4 text-body',
  lg: 'h-11 px-6 text-[14px]',
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-[#6366F1] to-[#7C6CF6] text-white shadow-[0_0_20px_rgba(99,102,241,0.35)] hover:brightness-110 hover:-translate-y-px',
  secondary:
    'border border-white/12 bg-[#161B2E] text-[#F8FAFC] hover:border-white/25 hover:bg-white/[0.08]',
  ghost:
    'bg-transparent text-[#94A3B8] hover:bg-white/[0.08] hover:text-[#F8FAFC]',
  soft:
    'border border-[#6366F1]/30 bg-[#6366F1]/15 text-[#C7D2FE] hover:bg-[#6366F1]/25',
  danger:
    'border border-red-500/30 bg-red-500/15 text-red-400 hover:bg-red-500/25',
}

/** Unified rounded-pill button system for TrueMarginHub dark UI. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    loading = false,
    href,
    asChild = false,
    className,
    children,
    disabled,
    target,
    rel,
    type = 'button',
    ...rest
  },
  ref,
) {
  const classes = cx(BASE_CLASSES, SIZE_CLASSES[size], VARIANT_CLASSES[variant], className)

  if (asChild && isValidElement<{ className?: string }>(children)) {
    return cloneElement(children as ReactElement<{ className?: string }>, {
      className: cx(classes, children.props.className),
    })
  }

  if (href) {
    return (
      <a href={href} target={target} rel={rel} className={classes}>
        {loading && <Spinner />}
        {children}
      </a>
    )
  }

  return (
    <button ref={ref} type={type} disabled={disabled || loading} {...rest} className={classes}>
      {loading && <Spinner />}
      {children}
    </button>
  )
})

export interface PillTabOption<T extends string> {
  id: T
  label: ReactNode
}

/** Shared rounded-full segmented pill tab switcher (matches 7D | 30D | 90D). */
export function PillTabs<T extends string>({
  options,
  value,
  onChange,
  size = 'sm',
  fullWidth = false,
  ariaLabel,
  className,
}: {
  options: readonly PillTabOption<T>[]
  value: T
  onChange: (next: T) => void
  size?: 'sm' | 'md'
  fullWidth?: boolean
  ariaLabel?: string
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cx(
        'inline-flex flex-wrap items-center gap-0.5 rounded-full border border-white/12 bg-[#0B0E17]/85 p-1',
        fullWidth && 'w-full',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.id === value
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cx(
              'rounded-full font-semibold transition-all duration-150 whitespace-nowrap',
              fullWidth && 'flex-1 text-center',
              size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-body',
              active
                ? 'bg-gradient-to-r from-[#6366F1] to-[#7C6CF6] text-white shadow-[0_0_16px_rgba(99,102,241,0.4)]'
                : 'text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F8FAFC]',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
