import { useEffect, useState } from 'react'
import { Loader2, TicketPercent } from 'lucide-react'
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

export default function CouponPickerModal({ open, onClose, onSelect, applyingCode }) {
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

  return (
    <Modal open={open} onClose={onClose} title="Chọn mã giảm giá" size="md">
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
          {items.map((c) => {
            const canUse = c.status === 'AVAILABLE'
            const busy = applyingCode === c.code
            return (
              <li
                key={c.id}
                className={`rounded-xl border p-4 ${canUse ? 'border-ink/20 bg-paper/60' : 'border-slate-200 bg-slate-50/80'}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-base font-bold tracking-wide text-ink">{c.code}</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-800">{valueLabel(c)}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
                <ul className="mt-2 space-y-0.5 text-xs text-slate-500">
                  {c.minOrder > 0 && <li>Đơn tối thiểu: {formatMoney(c.minOrder)}</li>}
                  {c.expiresAt && <li>Hết hạn: {formatDateTime(c.expiresAt)}</li>}
                  {c.usageLimit != null && <li>Giới hạn: {c.usageLimit} lượt toàn hệ thống</li>}
                  {c.discountPreview != null && canUse && (
                    <li className="font-medium text-emerald-700">Ước tính giảm: {formatMoney(c.discountPreview)}</li>
                  )}
                  {c.reason && <li className="text-amber-700">{c.reason}</li>}
                </ul>
                {canUse && (
                  <button
                    type="button"
                    className="btn-primary mt-3 w-full sm:w-auto"
                    disabled={!!applyingCode}
                    onClick={() => onSelect(c.code)}
                  >
                    {busy && <Loader2 className="animate-spin" size={16} />}
                    Sử dụng ngay
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}
