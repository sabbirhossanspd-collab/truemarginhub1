import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, X } from 'lucide-react'
import { cx } from './ui'

function useDismiss(open: boolean, close: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close, ref])
}

export function Popover({
  trigger,
  children,
  align = 'left',
  width = 240,
  className,
}: {
  trigger: (p: { open: boolean; toggle: () => void }) => ReactNode
  children: (close: () => void) => ReactNode
  align?: 'left' | 'right'
  width?: number
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = () => setOpen(false)
  useDismiss(open, close, ref)
  return (
    <div ref={ref} className={cx('relative', className)}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          className={cx(
            'absolute top-full z-50 mt-2 max-w-[calc(100vw-24px)] origin-top animate-pop rounded-card border border-line bg-elevated p-1.5 shadow-pop',
            align === 'right' ? 'right-0' : 'left-0',
          )}
          style={{ width }}
        >
          {children(close)}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ icon, children, hint, onClick, danger, active }: { icon?: ReactNode; children: ReactNode; hint?: ReactNode; onClick?: () => void; danger?: boolean; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left text-body transition-colors hover:bg-hover',
        danger ? 'text-danger' : 'text-fg',
        active && 'bg-hover',
      )}
    >
      {icon && <span className={cx('shrink-0', danger ? 'text-danger' : 'text-muted')}>{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint && <span className="text-meta text-subtle">{hint}</span>}
    </button>
  )
}

export const MenuDivider = () => <div className="my-1.5 h-px bg-line" />
export const MenuLabel = ({ children }: { children: ReactNode }) => <div className="px-2.5 pt-1.5 pb-1 text-micro font-medium tracking-[0.08em] text-subtle uppercase">{children}</div>

export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  icon,
  align,
  width = 220,
}: {
  label: string
  value: T
  options: { value: T; label: string; hint?: ReactNode; swatch?: string }[]
  onChange: (v: T) => void
  icon?: ReactNode
  align?: 'left' | 'right'
  width?: number
}) {
  const current = options.find((o) => o.value === value)
  return (
    <Popover
      align={align}
      width={width}
      trigger={({ open, toggle }) => (
        <button
          onClick={toggle}
          aria-haspopup="listbox"
          aria-expanded={open}
          className={cx(
            'inline-flex h-9 items-center gap-1.5 rounded-control border px-3 text-body whitespace-nowrap transition-colors',
            open ? 'border-primary/50 bg-hover' : 'border-line bg-elevated hover:bg-hover',
          )}
        >
          {icon && <span className="text-subtle">{icon}</span>}
          <span className="text-muted">{label}</span>
          <span className="font-medium text-fg">{current?.label}</span>
          <ChevronDown className={cx('size-3.5 text-subtle transition-transform', open && 'rotate-180')} />
        </button>
      )}
    >
      {(close) => (
        <div role="listbox">
          <MenuLabel>{label}</MenuLabel>
          {options.map((o) => (
            <button
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              onClick={() => {
                onChange(o.value)
                close()
              }}
              className="flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left text-body text-fg hover:bg-hover"
            >
              {o.swatch && <span className="size-2 rounded-full" style={{ background: o.swatch }} />}
              <span className="flex-1">{o.label}</span>
              {o.hint && <span className="text-meta text-subtle tabular">{o.hint}</span>}
              <Check className={cx('size-4 text-primary-hi', o.value !== value && 'invisible')} />
            </button>
          ))}
        </div>
      )}
    </Popover>
  )
}

function useLockAndEsc(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
}

export function Modal({
  open,
  onClose,
  title,
  description,
  icon,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  icon?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  useLockAndEsc(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal aria-label={title}>
      <div className="absolute inset-0 animate-fade bg-[#05080F]/75 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cx(
          'relative flex max-h-[92vh] w-full animate-pop flex-col overflow-hidden rounded-t-panel border border-line bg-surface shadow-pop sm:rounded-panel',
          size === 'sm' && 'sm:max-w-[420px]',
          size === 'md' && 'sm:max-w-[520px]',
          size === 'lg' && 'sm:max-w-[680px]',
          size === 'xl' && 'sm:max-w-[960px]',
        )}
      >
        <span className="hairline-top absolute inset-x-10 top-0 h-px" />
        <div className="flex items-start gap-3 px-6 pt-6 pb-4">
          {icon}
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-fg">{title}</h2>
            {description && <p className="mt-1 text-body text-muted">{description}</p>}
          </div>
          <button onClick={onClose} className="-mt-1 -mr-2 rounded-full p-1.5 text-subtle hover:bg-white/[0.08] hover:text-fg" aria-label="Close dialog">
            <X className="size-4" />
          </button>
        </div>
        {children && <div className="scroll-thin overflow-y-auto px-6 pb-5">{children}</div>}
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-bg/40 px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({ open, onClose, children, label, width = 480 }: { open: boolean; onClose: () => void; children: ReactNode; label: string; width?: number }) {
  useLockAndEsc(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[65]" role="dialog" aria-modal aria-label={label}>
      <div className="absolute inset-0 animate-fade bg-[#05080F]/60" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full animate-drawer flex-col border-l border-line bg-surface shadow-pop" style={{ maxWidth: width }}>
        {children}
      </aside>
    </div>,
    document.body,
  )
}
