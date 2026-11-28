import { Check, Package, Truck, XCircle, ClipboardCheck, CircleDot } from 'lucide-react'
import { ORDER_STATUS, ORDER_STEPS } from '../utils/constants'
import { formatDateTime } from '../utils/format'

const STEP_ICONS = {
  PENDING: ClipboardCheck,
  CONFIRMED: Package,
  SHIPPING: Truck,
  COMPLETED: Check,
  CANCELLED: XCircle,
}

/**
 * Timeline doc theo doi don hang (admin).
 * completed = xanh, current = xanh royal, upcoming = xam.
 * Ghep statusHistory (neu co) de hien gio + nhan vien + ghi chu.
 */
export default function OrderTimeline({ status, orderDate, history = [] }) {
  if (status === 'CANCELLED') {
    const cancelLog = [...history].reverse().find((h) => h.toStatus === 'CANCELLED')
    return (
      <div className="rounded-xl border border-red-100 bg-red-50/80 p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500 text-white">
            <XCircle size={20} />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-red-800">Đơn hàng đã hủy</p>
            <p className="mt-0.5 text-sm text-red-700/80">{ORDER_STATUS.CANCELLED.timelineDesc}</p>
            {cancelLog && (
              <p className="mt-2 text-xs text-red-600">
                {formatDateTime(cancelLog.createdAt)}
                {cancelLog.staffName ? ` · ${cancelLog.staffName}` : ''}
                {cancelLog.note ? ` · ${cancelLog.note}` : ''}
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  const currentIdx = ORDER_STEPS.indexOf(status)
  const logByStatus = Object.fromEntries(history.filter((h) => h.toStatus).map((h) => [h.toStatus, h]))

  return (
    <ol className="relative space-y-0" aria-label="Tiến trình theo dõi đơn hàng">
      {ORDER_STEPS.map((step, i) => {
        const done = i < currentIdx || status === 'COMPLETED'
        const active = i === currentIdx && status !== 'COMPLETED'
        const upcoming = i > currentIdx && status !== 'COMPLETED'
        const meta = ORDER_STATUS[step]
        const Icon = STEP_ICONS[step] ?? CircleDot
        const log = logByStatus[step]
        const time = step === 'PENDING' ? orderDate : log?.createdAt

        let ring = 'border-slate-200 bg-slate-100 text-slate-400'
        let titleCls = 'text-slate-400'
        let line = 'bg-slate-200'
        if (done) {
          ring = 'border-emerald-500 bg-emerald-500 text-white'
          titleCls = 'text-slate-800'
          line = 'bg-emerald-400'
        } else if (active) {
          ring = 'border-[#2563EB] bg-[#2563EB] text-white shadow-[0_0_0_4px_rgba(37,99,235,0.15)]'
          titleCls = 'text-[#172B4D]'
          line = 'bg-slate-200'
        }

        return (
          <li key={step} className="relative flex gap-4 pb-8 last:pb-0">
            {i < ORDER_STEPS.length - 1 && (
              <span className={`absolute left-[19px] top-10 h-[calc(100%-24px)] w-0.5 ${done ? line : 'bg-slate-200'}`} aria-hidden />
            )}
            <span className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${ring}`}>
              {done ? <Check size={18} strokeWidth={2.5} /> : <Icon size={18} />}
            </span>
            <div className={`min-w-0 flex-1 pt-1 ${upcoming ? 'opacity-60' : ''}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className={`text-sm font-semibold ${titleCls}`}>{meta.timelineTitle ?? meta.label}</p>
                {time && <time className="text-xs text-slate-500">{formatDateTime(time)}</time>}
              </div>
              <p className="mt-0.5 text-sm text-slate-500">{meta.timelineDesc}</p>
              {(log?.staffName || log?.note || log?.customerMessage) && (
                <div className="mt-2 space-y-1 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  {log.staffName && <p>Phụ trách: <span className="font-medium text-slate-800">{log.staffName}</span></p>}
                  {log.note && <p>Ghi chú nội bộ: {log.note}</p>}
                  {log.customerMessage && (
                    <p className="flex items-start gap-1.5">
                      <span className="mt-0.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                      Thông báo khách: {log.customerMessage}
                    </p>
                  )}
                </div>
              )}
              {active && (
                <span className="mt-2 inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB] ring-1 ring-blue-100">
                  Đang ở bước này
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
