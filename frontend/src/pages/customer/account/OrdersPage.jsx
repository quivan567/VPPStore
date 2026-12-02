import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CircleCheck, CircleX, ClipboardList, CreditCard, Package, Truck } from 'lucide-react'
import { orderApi } from '../../../api'
import { useAsync } from '../../../components/useAsync'
import PaymentCountdown from '../../../components/PaymentCountdown'
import PayVnpayButton from '../../../components/PayVnpayButton'
import ProductImage from '../../../components/ProductImage'
import { EmptyState, ErrorState, PageHeader } from '../../../components/ui'
import { CUSTOMER_ORDER_STAGES, customerOrderStage } from '../../../utils/customerOrder'
import { formatDateTime, formatMoney } from '../../../utils/format'
import { useOrderRealtimeRefresh } from '../../../features/notifications/useOrderRealtimeRefresh'
import { usePaymentExpiryRefresh } from '../../../features/payment/usePaymentExpiryRefresh'
import { usePaymentCountdown } from '../../../features/payment/usePaymentCountdown'

const FILTERS = [
  { key: 'all', label: 'Tất cả', icon: ClipboardList },
  { key: 'payment', label: 'Chờ thanh toán', icon: CreditCard, stages: ['WAITING_PAYMENT'] },
  { key: 'preparing', label: 'Chuẩn bị hàng', icon: Package, stages: ['PENDING', 'CONFIRMED'] },
  { key: 'shipping', label: 'Đang giao', icon: Truck, stages: ['SHIPPING'] },
  { key: 'completed', label: 'Hoàn thành', icon: CircleCheck, stages: ['COMPLETED'] },
  { key: 'cancelled', label: 'Đã hủy', icon: CircleX, stages: ['CANCELLED'] },
]

function OrderCard({ order, stage, detailLink }) {
  const status = CUSTOMER_ORDER_STAGES[stage]
  const awaitingPayment = stage === 'WAITING_PAYMENT'
  const remaining = usePaymentCountdown(awaitingPayment ? order.paymentDeadline : null)
  const extraItems = Math.max(0, order.items.length - 2)

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <header className="flex flex-wrap items-start justify-between gap-2 bg-slate-50/80 px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-sm font-bold text-slate-800">{order.orderCode}</h2>
          <p className="mt-0.5 text-xs text-slate-600">{formatDateTime(order.orderDate)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${status?.style ?? 'bg-slate-100 text-slate-700'}`}>
            {status?.label ?? 'Đang cập nhật'}
          </span>
          <PaymentCountdown remaining={remaining} />
        </div>
      </header>
      <ul className="divide-y divide-slate-100 px-4 sm:px-5">
        {order.items.slice(0, 2).map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-3">
            <div aria-hidden="true">
              <ProductImage product={{ name: item.productName, imageUrl: item.imageUrl }} className="size-14 shrink-0 rounded-lg border border-slate-100 bg-white [&_img]:object-contain" emojiSize="text-xl" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium break-words text-slate-800">{item.productName}</p>
              <p className="mt-0.5 text-xs text-slate-600">Số lượng {item.quantity}</p>
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-800">{formatMoney(item.subtotal)}</p>
          </li>
        ))}
      </ul>
      {extraItems > 0 && (
        <Link to={detailLink} className="block border-t border-slate-100 px-4 py-2.5 text-sm font-medium text-ink hover:underline sm:px-5">
          Xem thêm {extraItems} mặt hàng
        </Link>
      )}
      <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-slate-100 px-4 py-3.5 sm:px-5">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-slate-600">
          Tổng tiền <strong className="text-lg font-bold tabular-nums text-ink">{formatMoney(order.totalAmount)}</strong>
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to={detailLink} className="btn-secondary">
            {stage === 'SHIPPING' ? 'Theo dõi đơn' : 'Xem chi tiết'} <ArrowRight size={15} aria-hidden="true" />
          </Link>
          {awaitingPayment && <PayVnpayButton orderId={order.id} disabled={remaining === 0}>Thanh toán</PayVnpayButton>}
        </div>
      </footer>
    </article>
  )
}

export default function OrdersPage() {
  const { data, loading, error, reload } = useAsync(() => orderApi.myOrders(), [])
  const [params] = useSearchParams()
  const filter = FILTERS.find((item) => item.key === params.get('status')) ?? FILTERS[0]
  const orders = (data ?? []).map((order) => ({ order, stage: customerOrderStage(order) }))
  const nextExpiry = orders.reduce((earliest, { order, stage }) => {
    const deadline = stage === 'WAITING_PAYMENT' ? Date.parse(order.paymentDeadline) : NaN
    return Number.isFinite(deadline) ? Math.min(earliest, deadline) : earliest
  }, Infinity)
  usePaymentExpiryRefresh(nextExpiry, reload)
  // Admin cap nhat trang thai -> badge/list doi ngay khi dang o trang nay
  useOrderRealtimeRefresh(reload)
  const list = filter.stages ? orders.filter(({ stage }) => filter.stages.includes(stage)) : orders

  return (
    <div>
      <PageHeader title="Đơn hàng của tôi" subtitle="Theo dõi tiến độ và xem lại các đơn đã đặt" />

      <nav aria-label="Lọc theo trạng thái đơn hàng" className="sticky top-0 z-20 mb-4 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
        <ul className="flex gap-1 overflow-x-auto [scrollbar-width:thin]">
          {FILTERS.map(({ key, label, icon: Icon, stages }) => {
            const count = stages ? orders.filter(({ stage }) => stages.includes(stage)).length : orders.length
            return (
              <li key={key} className="shrink-0 xl:grow">
                <Link
                  to={key === 'all' ? '/account/orders' : `/account/orders?status=${key}`}
                  preventScrollReset
                  aria-current={filter.key === key ? 'page' : undefined}
                  className="flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-transparent px-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink aria-[current=page]:border-blue-100 aria-[current=page]:bg-blue-50 aria-[current=page]:font-semibold aria-[current=page]:text-ink"
                >
                  <Icon size={15} className="shrink-0" aria-hidden="true" />
                  {label}
                  {count > 0 && <span className="font-semibold tabular-nums text-red-700">({count})</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {loading ? (
        <div role="status" className="space-y-3">
          <span className="sr-only">Đang tải đơn hàng…</span>
          {[0, 1].map((key) => (
            <div key={key} className="rounded-2xl border border-slate-200 bg-white p-4 motion-safe:animate-pulse sm:p-5" aria-hidden="true">
              <div className="flex justify-between gap-4">
                <div className="h-4 w-32 rounded bg-slate-100" />
                <div className="h-5 w-20 rounded bg-slate-100" />
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div className="size-14 rounded-lg bg-slate-100" />
                <div className="h-4 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-blue-200 bg-white">
          <EmptyState
            icon={filter.icon}
            title={orders.length ? 'Không có đơn ở trạng thái này' : 'Bạn chưa có đơn hàng nào'}
            action={orders.length
              ? <Link to="/account/orders" className="btn-secondary">Xem tất cả đơn</Link>
              : <Link to="/products" className="btn-primary">Khám phá sản phẩm</Link>}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(({ order, stage }) => (
            <OrderCard key={order.id} order={order} stage={stage} detailLink={{
              pathname: `/account/orders/${order.id}`,
              search: filter.key === 'all' ? '' : `?status=${filter.key}`,
            }} />
          ))}
        </div>
      )}
    </div>
  )
}
