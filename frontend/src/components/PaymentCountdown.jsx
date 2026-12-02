import { Clock3 } from 'lucide-react'

export default function PaymentCountdown({ remaining }) {
  if (remaining === null) return null
  const countdown = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60]
    .map((value) => String(value).padStart(2, '0')).join(':')

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-700 ring-1 ring-inset ring-red-200 sm:text-sm">
      <Clock3 size={15} className="shrink-0" aria-hidden="true" />
      {remaining === 0 ? (
        <span role="status">Đã hết hạn · Đang cập nhật trạng thái</span>
      ) : (
        <span className="whitespace-nowrap">Còn <span role="timer" className="font-bold tabular-nums">{countdown}</span></span>
      )}
    </span>
  )
}
