import { useEffect, useState } from 'react'
import { Check, Loader2, TicketPercent } from 'lucide-react'
import { couponApi } from '../api'
import { errorMessage } from '../api/client'
import { Modal, EmptyState, ErrorState } from './ui'
import { formatDateTime, formatMoney } from '../utils/format'

function valueLabel(c) {
  if (c.type === 'PERCENT') return `Giảm ${c.value}%`
  return `Giảm ${formatMoney(c.value)}`
}

function StatusBadge({ status }) {
  const map = {
    AVAILABLE: { label: 'Có thể dùng', className: 'bg-emerald-100 text-emerald-800' },
    USED: { label: 'Đã dùng', className: 'bg-slate-100 text-slate-600' },
    MIN_ORDER_NOT_MET: { label: 'Chưa đủ điều kiện', className: 'bg-amber-100 text-amber-800' },
    EXHAUSTED: { label: 'Hết lượt', className: 'bg-slate-100 text-slate-500' },
  }
  const m = map[status] ?? map.EXHAUSTED
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${m.className}`}>{m.label}</span>
}

export default function CouponPickerModal({ open, onClose, onSelect, applying, applyingCode, selectedCode, applyError }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!open) return undefined
    let alive = true
    setLoading(true)
    setError(null)
    couponApi
      .available()
      .then((list) => {
        if (alive) setItems(Array.isArray(list) ? list : [])
      })
      .catch((e) => {
        if (alive) {
          setItems([])
          setError(errorMessage(e))
        }
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [open, reloadKey])

  const orderedItems = [...items].sort((a, b) => Number(b.status === 'AVAILABLE') - Number(a.status === 'AVAILABLE'))

  return (
    <Modal open={open} onClose={onClose} title="Chọn mã giảm giá" size="md">
      {applyError && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{applyError}</p>}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
          <Loader2 className="animate-spin" size={18} /> Đang tải mã giảm giá...
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={TicketPercent}
          title="Chưa có mã giảm giá"
          description="Hiện cửa hàng chưa có mã khả dụng. Bạn vẫn có thể nhập mã thủ công nếu được cấp riêng."
        />
      ) : (
        <ul className="space-y-3">
          {orderedItems.map((c) => {
            const canUse = c.status === 'AVAILABLE'
            const busy = applyingCode === c.code
            const selected = canUse && selectedCode === c.code
            return (
              <li
                key={c.id}
                className={`overflow-hidden rounded-xl border ${canUse ? 'border-ink/20 bg-white' : 'border-slate-200 bg-slate-50'}`}
              >
                <div className={`flex items-start gap-3 px-4 py-3 ${canUse ? 'bg-linear-to-r from-blue-50 to-white' : ''}`}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-ink shadow-sm">
                    <TicketPercent size={20} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg leading-tight font-bold text-ink">{valueLabel(c)}</p>
                    <p className="mt-0.5 wrap-break-word font-mono text-xs font-semibold text-slate-600">{c.code}</p>
                  </div>
                  {selected ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Đang dùng</span> : <StatusBadge status={c.status} />}
                </div>
                <div className="flex flex-wrap items-end justify-between gap-3 border-t border-dashed border-slate-200 px-4 py-3">
                  <ul className="space-y-1 text-xs text-slate-600">
                    {c.minOrder > 0 && <li>Đơn tối thiểu: {formatMoney(c.minOrder)}</li>}
                    {c.expiresAt && <li>Hết hạn: {formatDateTime(c.expiresAt)}</li>}
                    {c.usageLimit != null && <li>Giới hạn: {c.usageLimit} lượt toàn hệ thống</li>}
                    {c.discountPreview != null && canUse && (
                      <li className="font-medium text-emerald-700">Ước tính giảm: {formatMoney(c.discountPreview)}</li>
                    )}
                    {c.reason && <li className="text-amber-700">{c.reason}</li>}
                  </ul>
                  {canUse && !selected && (
                    <button
                      type="button"
                      className="btn-primary btn-sm ml-auto"
                      disabled={applying}
                      onClick={() => onSelect(c.code)}
                    >
                      {busy ? <Loader2 className="animate-spin" size={16} aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
                      {busy ? 'Đang áp dụng…' : 'Áp dụng'}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}
