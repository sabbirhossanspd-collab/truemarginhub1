import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Check, Loader2, Minus, Search } from 'lucide-react'
import { couriers, riskLevel, statusColor, type CourierId, type OrderStatus, type PaymentStatus } from '../data'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Surfaces ---------- */
export function Card({ children, className, raised }: { children: ReactNode; className?: string; raised?: boolean }) {
  return (
    <div className={cx('rounded-card border border-line bg-surface', raised ? 'shadow-raised' : 'shadow-card', className)}>{children}</div>
  )
}

export function CardHeader({ title, subtitle, action, icon, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon}
        <div className="min-w-0">
          <h3 className="text-h3 font-semibold tracking-[-0.01em] text-fg">{title}</h3>
          {subtitle && <p className="mt-0.5 text-meta text-muted">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

/* ---------- Buttons ---------- */
export const Spinner = ({ className }: { className?: string }) => <Loader2 className={cx('size-4 animate-spin', className)} />

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button(
  { variant = 'secondary', size = 'md', loading, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55',
        size === 'sm' && 'h-8 px-3 text-meta',
        size === 'md' && 'h-9 px-3.5 text-body',
        size === 'lg' && 'h-11 px-4 text-[14px]',
        variant === 'primary' && 'bg-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_1px_2px_rgba(0,0,0,.4)] hover:bg-[#8579FA]',
        variant === 'secondary' && 'border border-line bg-elevated text-fg hover:border-[#33405A] hover:bg-hover',
        variant === 'ghost' && 'text-muted hover:bg-hover hover:text-fg',
        variant === 'soft' && 'bg-primary/12 text-primary-hi hover:bg-primary/20',
        variant === 'danger' && 'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/18',
        className,
      )}
    >
      {loading && <Spinner />}
      {children}
    </button>
  )
})

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }>(function IconButton(
  { label, active, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      {...rest}
      className={cx(
        'relative inline-flex size-9 items-center justify-center rounded-control text-muted transition-colors hover:bg-hover hover:text-fg',
        active && 'bg-hover text-fg',
        className,
      )}
    >
      {children}
    </button>
  )
})

/* ---------- Inputs ---------- */
export function SearchField({ className, kbd, ...rest }: InputHTMLAttributes<HTMLInputElement> & { kbd?: string }) {
  return (
    <div className={cx('relative', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
      <input
        {...rest}
        className="h-9 w-full rounded-control border border-line bg-bg/60 pr-12 pl-9 text-body text-fg transition focus:border-primary/60 focus:bg-bg focus:shadow-focus focus:outline-none"
      />
      {kbd && (
        <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-line bg-elevated px-1.5 py-px font-mono text-micro text-muted">
          {kbd}
        </kbd>
      )}
    </div>
  )
}

export function TextField({ label, hint, icon, trailing, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; icon?: ReactNode; trailing?: ReactNode }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 flex items-center justify-between text-meta font-medium text-muted">
        {label}
        {hint}
      </span>
      <span className="relative block">
        {icon && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle">{icon}</span>}
        <input
          {...rest}
          className={cx(
            'h-11 w-full rounded-control border border-line bg-bg/70 text-[14px] text-fg transition focus:border-primary/60 focus:shadow-focus focus:outline-none',
            icon ? 'pl-10' : 'pl-3.5',
            trailing ? 'pr-11' : 'pr-3.5',
          )}
        />
        {trailing && <span className="absolute top-1/2 right-2 -translate-y-1/2">{trailing}</span>}
      </span>
    </label>
  )
}

export function Checkbox({ checked, indeterminate, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      className={cx(
        'flex size-4 shrink-0 items-center justify-center rounded-[5px] border transition',
        checked || indeterminate ? 'border-primary bg-primary text-white' : 'border-[#33405A] bg-bg hover:border-muted',
      )}
    >
      {indeterminate ? <Minus className="size-3" strokeWidth={3} /> : checked && <Check className="size-3" strokeWidth={3} />}
    </button>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-[#2A3549]')}
    >
      <span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow transition-all', checked ? 'left-[18px]' : 'left-0.5')} />
    </button>
  )
}

export function Segmented<T extends string>({ options, value, onChange, size = 'sm' }: { options: readonly T[]; value: T; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="inline-flex rounded-control border border-line bg-bg/60 p-0.5" role="tablist">
      {options.map((o) => (
        <button
          key={o}
          role="tab"
          aria-selected={value === o}
          onClick={() => onChange(o)}
          className={cx(
            'rounded-[6px] px-2.5 font-medium transition',
            size === 'sm' ? 'h-7 text-meta' : 'h-8 text-body',
            value === o ? 'bg-elevated text-fg shadow-[inset_0_0_0_1px_#2E3A50]' : 'text-muted hover:text-fg',
          )}
        >
          {o}
        </button>
      ))}
    </div>
  )
}

/* ---------- Badges & indicators ---------- */
export function Badge({ color = '#929DB0', dot, children, className }: { color?: string; dot?: boolean; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx('inline-flex h-[22px] items-center gap-1.5 rounded-full px-2 text-meta font-medium whitespace-nowrap', className)}
      style={{ color, background: color + '17', boxShadow: `inset 0 0 0 1px ${color}2e` }}
    >
      {dot && <span className="size-1.5 rounded-full" style={{ background: color }} />}
      {children}
    </span>
  )
}

export const StatusBadge = ({ status }: { status: OrderStatus }) => (
  <Badge color={statusColor[status]} dot>
    {status}
  </Badge>
)

const payColor: Record<PaymentStatus, string> = { Paid: '#31C48D', COD: '#929DB0', Unpaid: '#F4B860', Refunded: '#F16B75' }
export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-meta font-medium" style={{ color: payColor[status] }}>
      <span className="size-1.5 rounded-[2px]" style={{ background: payColor[status] }} />
      {status === 'COD' ? 'Cash on delivery' : status}
    </span>
  )
}

export function CourierLogo({ id, size = 'md' }: { id: CourierId; size?: 'xs' | 'sm' | 'md' | 'lg' }) {
  const c = couriers[id]
  const dims = { xs: 'size-5 text-[9px] rounded-[5px]', sm: 'size-6 text-[10px] rounded-[6px]', md: 'size-8 text-[12px] rounded-control', lg: 'size-10 text-[14px] rounded-[10px]' }[size]
  return (
    <span
      className={cx('inline-flex shrink-0 items-center justify-center font-bold tracking-tight text-white', dims)}
      style={{ background: c.color, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.25), inset 0 -1px 0 rgba(0,0,0,.15)' }}
    >
      {c.mark}
    </span>
  )
}

const hues = ['#7567F8', '#4E9BFF', '#F4B860', '#F16B75', '#4E9BFF', '#31C48D', '#A79FFF', '#F2925C']
export function Avatar({ name, size = 30 }: { name: string; size?: number }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('')
  const hue = hues[(name.charCodeAt(0) + name.length) % hues.length]
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, fontSize: size * 0.36, background: hue + '22', color: hue, boxShadow: `inset 0 0 0 1px ${hue}33` }}
    >
      {initials}
    </span>
  )
}

export function Delta({ value, invert, suffix = '%' }: { value: number; invert?: boolean; suffix?: string }) {
  const good = invert ? value <= 0 : value >= 0
  return (
    <span className={cx('inline-flex items-center gap-0.5 text-meta font-semibold tabular', good ? 'text-success' : 'text-danger')}>
      {value >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
      {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  )
}

export function RiskBadge({ value, compact }: { value: number; compact?: boolean }) {
  const lvl = riskLevel(value)
  const color = lvl === 'High' ? '#F16B75' : lvl === 'Medium' ? '#F4B860' : '#31C48D'
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="w-[3px] rounded-full" style={{ height: 6 + i * 3, background: i <= (lvl === 'High' ? 2 : lvl === 'Medium' ? 1 : 0) ? color : '#2A3549' }} />
        ))}
      </span>
      <span className="text-meta font-medium" style={{ color }}>
        {lvl}
        {!compact && <span className="ml-1 text-muted tabular">{value}%</span>}
      </span>
    </span>
  )
}

export function IconChip({ children, color = '#7567F8', size = 'md' }: { children: ReactNode; color?: string; size?: 'sm' | 'md' }) {
  return (
    <span
      className={cx('inline-flex shrink-0 items-center justify-center rounded-[10px]', size === 'md' ? 'size-10' : 'size-8 rounded-control')}
      style={{ color, background: `linear-gradient(145deg, ${color}26, ${color}0d)`, boxShadow: `inset 0 0 0 1px ${color}33` }}
    >
      {children}
    </span>
  )
}

export function DeltaPill({ value, invert, suffix = '%' }: { value: number; invert?: boolean; suffix?: string }) {
  const good = invert ? value <= 0 : value >= 0
  return (
    <span className={cx('inline-flex h-[22px] items-center gap-0.5 rounded-full px-1.5 text-meta font-semibold tabular', good ? 'bg-success/12 text-success' : 'bg-danger/12 text-danger')}>
      {value >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
      {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  )
}

export function MetricCard({
  label,
  value,
  delta,
  invert,
  foot,
  icon,
  iconColor = '#7567F8',
  children,
  highlight,
}: {
  label: string
  value: ReactNode
  delta?: number
  invert?: boolean
  foot?: ReactNode
  icon?: ReactNode
  iconColor?: string
  children?: ReactNode
  highlight?: boolean
}) {
  return (
    <div
      className={cx(
        'relative overflow-hidden rounded-card border p-5 shadow-card',
        highlight ? 'border-primary/35 bg-[linear-gradient(140deg,rgba(117,103,248,.22)_0%,rgba(78,155,255,.08)_55%,#151d2b_100%)]' : 'border-line bg-surface',
      )}
    >
      {highlight && <span className="pointer-events-none absolute -top-16 -right-10 size-40 rounded-full bg-primary/20 blur-3xl" />}
      <div className="relative flex items-center gap-3">
        {icon && <IconChip color={highlight ? '#F4F6FC' : iconColor}>{icon}</IconChip>}
        <span className="flex-1 text-body font-medium text-muted">{label}</span>
        {delta !== undefined && <DeltaPill value={delta} invert={invert} />}
      </div>
      <div className="relative mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-metric font-semibold tracking-[-0.03em] text-fg tabular">{value}</div>
          {foot && <div className="mt-2 text-meta text-muted">{foot}</div>}
        </div>
        {children}
      </div>
    </div>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: string; count?: number; color?: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="scroll-thin flex gap-1 overflow-x-auto" role="tablist">
      {tabs.map((t) => {
        const active = t.value === value
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cx('relative flex h-11 shrink-0 items-center gap-2 px-3 text-body font-medium whitespace-nowrap transition-colors', active ? 'text-fg' : 'text-muted hover:text-fg')}
          >
            {t.color && <span className="size-1.5 rounded-full" style={{ background: t.color }} />}
            {t.label}
            {t.count !== undefined && (
              <span className={cx('rounded-full px-1.5 text-micro font-semibold tabular', active ? 'bg-primary/20 text-primary-hi' : 'bg-white/[0.05] text-subtle')}>{t.count}</span>
            )}
            {active && <span className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-primary" />}
          </button>
        )
      })}
    </div>
  )
}

export function ProgressBar({ value, color = '#7567F8', className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cx('h-1.5 overflow-hidden rounded-full bg-[#1F2A3C]', className)}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, value)}%`, background: color }} />
    </div>
  )
}

/* ---------- States ---------- */
export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="relative mb-4 flex size-12 items-center justify-center rounded-card border border-line bg-elevated text-muted">
        <span className="absolute -inset-3 -z-0 rounded-[20px] border border-dashed border-line-soft" />
        {icon}
      </div>
      <h4 className="text-h3 font-semibold text-fg">{title}</h4>
      <p className="mt-1 max-w-sm text-body text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cx('skeleton rounded-control', className)} />

/* ---------- Brand ---------- */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id="tmh-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9488FF" />
          <stop offset="1" stopColor="#5A4BEA" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#tmh-g)" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" fill="none" stroke="#fff" strokeOpacity=".18" />
      {/* Margin waterfall: revenue → costs → true margin */}
      <rect x="7" y="8.5" width="18" height="3.4" rx="1.7" fill="#fff" />
      <rect x="12.5" y="14.3" width="12.5" height="3.4" rx="1.7" fill="#fff" fillOpacity=".55" />
      <rect x="18" y="20.1" width="7" height="3.4" rx="1.7" fill="#4E9BFF" />
    </svg>
  )
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      {!compact && (
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-fg">
          TrueMargin<span className="text-muted">Hub</span>
        </span>
      )}
    </span>
  )
}

export function AiMark({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex size-8 shrink-0 items-center justify-center rounded-control border border-primary/30 bg-primary/12 text-primary-hi', className)}>
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
        <path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8L11 3zm7.5 10.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9.9-2.6z" />
      </svg>
    </span>
  )
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('text-micro font-medium tracking-[0.08em] text-subtle uppercase', className)}>{children}</div>
}
