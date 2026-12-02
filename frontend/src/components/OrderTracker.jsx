import { Check, ClipboardCheck, CreditCard, Package, Truck } from 'lucide-react'

const STEPS = [
  { stage: 'PENDING', label: 'Xác nhận', icon: ClipboardCheck },
  { stage: 'CONFIRMED', label: 'Chuẩn bị', icon: Package },
  { stage: 'SHIPPING', label: 'Đang giao', icon: Truck },
  { stage: 'COMPLETED', label: 'Hoàn thành', icon: Check },
]

export default function OrderTracker({ stage }) {
  const awaitingPayment = stage === 'WAITING_PAYMENT'
  const current = STEPS.findIndex((step) => step.stage === (awaitingPayment ? 'PENDING' : stage))
  if (current < 0) return null

  return (
    <ol className="mt-4 grid grid-cols-4 rounded-xl bg-slate-50 px-2 py-4 sm:px-4" aria-label="Các bước xử lý đơn">
      {STEPS.map((step, index) => {
        const active = index === current
        const done = index < current || stage === 'COMPLETED'
        const paymentStep = awaitingPayment && index === 0
        const Icon = paymentStep ? CreditCard : step.icon

        return (
          <li key={step.stage} aria-current={active ? 'step' : undefined} className="relative flex min-w-0 flex-col items-center text-center">
            {index > 0 && <span className={`absolute right-1/2 top-[1.125rem] h-px w-full ${index <= current ? 'bg-blue-400' : 'bg-slate-300'}`} aria-hidden="true" />}
            <span className={`relative grid size-9 shrink-0 place-items-center rounded-xl ring-4 ring-slate-50 ${done || active ? 'bg-ink text-white' : 'border border-slate-200 bg-white text-slate-500'}`}>
              <Icon size={16} aria-hidden="true" />
            </span>
            <span className={`mt-2 px-0.5 text-xs ${done || active ? 'font-semibold text-ink' : 'text-slate-600'}`}>
              {paymentStep ? 'Thanh toán' : step.label}
              {done && !active && <span className="sr-only">, đã hoàn tất</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
