import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Loader2, X } from 'lucide-react'
import { ORDER_STATUS, PAYMENT_STATUS } from '../utils/constants'

export function Spinner({ className = '', label }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-2 py-10 text-slate-500 ${className}`}>
      <Loader2 className="motion-safe:animate-spin" size={20} aria-hidden="true" />
      <span className={label ? 'text-sm' : 'sr-only'}>{label ?? 'Đang tải…'}</span>
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon size={30} />
      </div>
      <h3 className="text-base font-semibold text-slate-700">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <AlertTriangle className="mb-2 text-red-400" size={32} />
      <p className="text-sm text-slate-600">{message || 'Đã có lỗi xảy ra'}</p>
      {onRetry && (
        <button type="button" className="btn-secondary btn-sm mt-3" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  )
}

const badgeBase = 'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset'

export function OrderStatusBadge({ status, awaitingPayment = false }) {
  if (awaitingPayment) return <span className={`${badgeBase} ${ORDER_STATUS.PENDING.badge}`}>Chờ thanh toán</span>
  const s = ORDER_STATUS[status] ?? { label: status, badge: 'bg-slate-100 text-slate-700 ring-slate-200' }
  return <span className={`${badgeBase} ${s.badge}`}>{s.label}</span>
}

export function PaymentBadge({ status }) {
  const s = PAYMENT_STATUS[status] ?? PAYMENT_STATUS.UNPAID
  return <span className={`${badgeBase} ${s.badge}`}>{s.label}</span>
}

export function ActiveBadge({ active, on = 'Đang bán', off = 'Đã ẩn' }) {
  return (
    <span
      className={`${badgeBase} ${active ? 'bg-emerald-100 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}
    >
      {active ? on : off}
    </span>
  )
}

export function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null
  const pages = []
  const start = Math.max(0, Math.min(page - 2, totalPages - 5))
  for (let i = start; i < Math.min(totalPages, start + 5); i++) pages.push(i)
  const btn = 'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition'
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-1.5" aria-label="Phân trang">
      <button
        type="button"
        className={`${btn} border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40`}
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        aria-label="Trang trước"
      >
        <ChevronLeft size={16} />
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={`${btn} ${p === page ? 'border-ink bg-ink text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'}`}
        >
          {p + 1}
        </button>
      ))}
      <button
        type="button"
        className={`${btn} border-slate-300 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40`}
        disabled={page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
        aria-label="Trang sau"
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  )
}

export function Modal({ open, title, onClose, children, footer, size = 'md' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div
        ref={ref}
        className={`surface-enter relative flex max-h-[92dvh] w-full ${widths[size]} flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-800">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title, message, confirmText = 'Xác nhận', danger, loading, onConfirm, onClose }) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Hủy
          </button>
          <button type="button" className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={loading}>
            {loading && <Loader2 className="motion-safe:animate-spin" size={16} aria-hidden="true" />}
            {confirmText}
          </button>
        </>
      }
    >
      <p className="text-sm text-slate-600">{message}</p>
    </Modal>
  )
}

export function Field({ id, label, error, required, children, hint }) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="label">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p id={id ? `${id}-error` : undefined} className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export function QuantityInput({ value, min = 1, max = 999, onChange, disabled }) {
  const clamp = (n) => Math.min(Math.max(Number.isFinite(n) ? n : min, min), max)
  const btn = 'flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40'
  return (
    <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
      <button type="button" className={btn} disabled={disabled || value <= min} onClick={() => onChange(clamp(value - 1))} aria-label="Giảm số lượng">
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        onChange={(e) => onChange(clamp(parseInt(e.target.value, 10)))}
        className="h-9 w-12 border-x border-slate-300 text-center text-sm outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        aria-label="Số lượng"
      />
      <button type="button" className={btn} disabled={disabled || value >= max} onClick={() => onChange(clamp(value + 1))} aria-label="Tăng số lượng">
        +
      </button>
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function useDebounce(value, delay = 400) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}
