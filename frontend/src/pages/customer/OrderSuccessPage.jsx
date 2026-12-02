import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Package, XCircle } from 'lucide-react'
import { orderApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import { ErrorState, PaymentBadge, Spinner } from '../../components/ui'
import { formatDateTime, formatMoney } from '../../utils/format'
import { PAYMENT_METHOD } from '../../utils/constants'
import { CUSTOMER_ORDER_STAGES, customerOrderStage } from '../../utils/customerOrder'

export default function OrderSuccessPage() {
  const { id } = useParams()
  const location = useLocation()
  const passed = location.state?.order
  const { data, loading, error, reload } = useAsync(() => (passed ? Promise.resolve(passed) : orderApi.myOrder(id)), [id])

  if (loading) return <Spinner className="py-24" />
  if (error || !data) return <ErrorState message={error} onRetry={reload} />
  const order = data
  const cancelled = order.orderStatus === 'CANCELLED'
  const stage = customerOrderStage(order)
  const status = CUSTOMER_ORDER_STAGES[stage]
  const StatusIcon = cancelled ? XCircle : CheckCircle2

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <section className={`rounded-2xl border bg-linear-to-br px-5 py-7 sm:px-8 ${cancelled ? 'border-red-100 from-red-50 to-white' : 'border-emerald-100 from-emerald-50 via-white to-blue-50'}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className={`grid size-14 shrink-0 place-items-center rounded-2xl bg-white shadow-sm ${cancelled ? 'text-red-700' : 'text-emerald-700'}`}>
            <StatusIcon size={31} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{cancelled ? 'Đơn hàng đã hủy' : 'Đặt hàng thành công!'}</h1>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {stage === 'WAITING_PAYMENT' ? 'Hoàn tất thanh toán để cửa hàng xác nhận đơn.'
                : stage === 'PENDING' ? 'Cửa hàng đã nhận đơn. Bạn có thể theo dõi tiến độ xác nhận và giao hàng.'
                  : 'Xem chi tiết đơn hàng và trạng thái thanh toán bên dưới.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-white px-3 py-1 text-sm text-ink">Mã đơn <strong>{order.orderCode}</strong></span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status?.style ?? 'bg-slate-100 text-slate-700'}`}>
                {status?.label ?? 'Đang cập nhật'}
              </span>
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2 sm:pl-18">
          <Link to={`/account/orders/${order.id}`} className="btn-primary">Theo dõi đơn hàng <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link to="/products" className="btn-secondary">Tiếp tục mua sắm</Link>
        </div>
      </section>

      <div className="grid items-start gap-4 sm:grid-cols-[1fr_1.15fr]">
        <section className="card p-5" aria-labelledby="order-success-delivery">
          <h2 id="order-success-delivery" className="font-semibold text-ink">Nhận hàng và thanh toán</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div><dt className="text-slate-600">Người nhận</dt><dd className="mt-0.5 font-medium text-slate-800">{order.recipientName} · {order.phone}</dd></div>
            <div><dt className="text-slate-600">Địa chỉ</dt><dd className="mt-0.5 wrap-break-word text-slate-800">{order.shippingAddress}</dd></div>
            <div><dt className="text-slate-600">Ngày đặt</dt><dd className="mt-0.5 text-slate-800">{formatDateTime(order.orderDate)}</dd></div>
            <div>
              <dt className="text-slate-600">Thanh toán</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2 text-slate-800">
                {PAYMENT_METHOD[order.paymentMethod] ?? order.paymentMethod}
                <PaymentBadge status={order.paymentStatus} />
              </dd>
            </div>
          </dl>
        </section>

        <section className="card overflow-hidden" aria-labelledby="order-success-summary">
          <h2 id="order-success-summary" className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 font-semibold text-ink">
            <Package size={19} aria-hidden="true" /> Tóm tắt đơn hàng
          </h2>
          <ul className="divide-y divide-slate-100 px-5 text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-start justify-between gap-3 py-3">
                <span className="min-w-0 wrap-break-word text-slate-800">{i.productName} <span className="whitespace-nowrap text-slate-600">× {i.quantity}</span></span>
                <span className="shrink-0 font-medium text-slate-800">{formatMoney(i.subtotal)}</span>
              </li>
            ))}
          </ul>
          {Number(order.discountAmount) > 0 && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-emerald-800">
              <span>Giảm giá {order.couponCode ? `(${order.couponCode})` : ''}</span>
              <span>-{formatMoney(order.discountAmount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-blue-100 bg-blue-50 px-5 py-4 text-ink">
            <span className="font-semibold">Tổng tiền</span>
            <span className="text-xl font-bold">{formatMoney(order.totalAmount)}</span>
          </div>
        </section>
      </div>
    </div>
  )
}
