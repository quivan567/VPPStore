import { Check, XCircle } from 'lucide-react'
import { ORDER_STATUS, ORDER_STEPS } from '../utils/constants'

/** Thanh theo doi trang thai don hang (Cho xac nhan -> Da xac nhan -> Dang giao -> Hoan thanh). */
export default function OrderTracker({ status }) {
  if (status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-red-700">
        <XCircle size={26} />
        <div>
          <p className="text-sm font-semibold">Đơn hàng đã bị hủy</p>
          <p className="text-xs">Nếu cần hỗ trợ, vui lòng liên hệ cửa hàng.</p>
        </div>
      </div>
    )
  }
  const current = ORDER_STEPS.indexOf(status)
  return (
    <ol className="flex items-start" aria-label="Tiến trình đơn hàng">
      {ORDER_STEPS.map((step, i) => {
        const done = i < current || status === 'COMPLETED'
        const active = i === current && status !== 'COMPLETED'
        return (
          <li key={step} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && <span className={`absolute right-1/2 top-4 h-0.5 w-full ${i <= current ? 'bg-blue-600' : 'bg-slate-200'}`} aria-hidden />}
            <span
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ring-4 ring-white ${
                done ? 'bg-blue-600 text-white' : active ? 'bg-blue-100 text-blue-700 ring-blue-100' : 'bg-slate-200 text-slate-500'
              }`}
            >
              {done ? <Check size={16} /> : i + 1}
            </span>
            <span className={`mt-2 text-xs ${done || active ? 'font-semibold text-slate-800' : 'text-slate-400'}`}>{ORDER_STATUS[step].label}</span>
          </li>
        )
      })}
    </ol>
  )
}
