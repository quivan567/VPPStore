import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, FileText } from 'lucide-react'
import { orderApi } from '../../../api'
import { useAsync } from '../../../components/useAsync'
import OrderTracker from '../../../components/OrderTracker'
import { ErrorState, PaymentBadge, Spinner } from '../../../components/ui'
import { formatDateTime, formatMoney } from '../../../utils/format'
import { PAYMENT_METHOD } from '../../../utils/constants'
import { CUSTOMER_ORDER_STAGES, customerOrderStage } from '../../../utils/customerOrder'
import PaymentCountdown from '../../../components/PaymentCountdown'
import PayVnpayButton from '../../../components/PayVnpayButton'
import { useOrderRealtimeRefresh } from '../../../features/notifications/useOrderRealtimeRefresh'
import { usePaymentCountdown } from '../../../features/payment/usePaymentCountdown'
import { usePaymentExpiryRefresh } from '../../../features/payment/usePaymentExpiryRefresh'

export default function OrderDetailPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { data: order, loading, error, reload } = useAsync(() => orderApi.myOrder(id), [id])
  usePaymentExpiryRefresh(Date.parse(order?.paymentDeadline), reload)
  useOrderRealtimeRefresh(reload, { orderId: id })
  const remaining = usePaymentCountdown(order?.paymentDeadline)

  if (loading) return <Spinner className="py-20" label="Đang tải chi tiết đơn hàng…" />
  if (error || !order) return <ErrorState message={error ?? 'Không tìm thấy đơn hàng'} onRetry={reload} />
  const stage = customerOrderStage(order)
  const status = CUSTOMER_ORDER_STAGES[stage]
  const filter = params.get('status')

  return (
    <div>
      <Link to={{ pathname: '/account/orders', search: filter ? `?status=${encodeURIComponent(filter)}` : '' }} className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Quay lại danh sách đơn hàng
      </Link>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-slate-800">Đơn hàng {order.orderCode}</h1>
            <p className="text-sm text-slate-500">Đặt lúc {formatDateTime(order.orderDate)}</p>
          </div>
          <span className={`rounded-md px-3 py-1.5 text-sm font-semibold ${status?.style ?? 'bg-slate-100 text-slate-700'}`}>
            {status?.label ?? 'Đang cập nhật'}
          </span>
        </div>
        <section className="mt-4 border-t border-slate-100 pt-4" aria-labelledby="order-progress">
          <h2 id="order-progress" className="font-semibold text-ink">Tiến trình đơn hàng</h2>
          {status?.description && <p className="mt-1 text-sm text-slate-600">{status.description}</p>}
          {stage !== 'CANCELLED' && <OrderTracker stage={stage} />}
        </section>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Thông tin nhận hàng</h2>
          <p className="text-sm font-medium text-slate-800">{order.recipientName}</p>
          <p className="text-sm text-slate-600">{order.phone}</p>
          <p className="text-sm text-slate-600">{order.shippingAddress}</p>
          {order.note && <p className="mt-2 text-sm italic text-slate-500">Ghi chú: {order.note}</p>}
        </div>
        <div className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Thanh toán</h2>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-800">
            <span>{PAYMENT_METHOD[order.paymentMethod] ?? order.paymentMethod}</span>
            {(order.paymentMethod !== 'COD' || order.paymentStatus === 'PAID') && <PaymentBadge status={order.paymentStatus} />}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Tổng tiền: <strong className="text-red-600">{formatMoney(order.totalAmount)}</strong>
          </p>
          {stage === 'WAITING_PAYMENT' && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <PaymentCountdown remaining={remaining} />
              <PayVnpayButton orderId={order.id} disabled={remaining === 0} />
            </div>
          )}
          {/* Nut xem hoa don PDF: mo tab moi, an khi don da huy (API tra 409) */}
          {order.orderStatus !== 'CANCELLED' && (
            <div className="mt-3">
              <a
                href={`/api/orders/my/${order.id}/invoice`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary btn-sm"
              >
                <FileText size={15} aria-hidden="true" /> Xem hóa đơn
              </a>
            </div>
          )}
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Sản phẩm</th>
                <th className="th text-right">Đơn giá</th>
                <th className="th text-right">SL</th>
                <th className="th text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((i) => (
                <tr key={i.id}>
                  <td className="td">
                    <Link to={`/products/${i.productId}`} className="font-medium text-slate-800 hover:text-ink hover:underline">
                      {i.productName}
                    </Link>
                  </td>
                  <td className="td text-right">{formatMoney(i.unitPrice)}</td>
                  <td className="td text-right">{i.quantity}</td>
                  <td className="td text-right font-medium">{formatMoney(i.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50">
                <td colSpan={3} className="td text-right font-semibold">Tổng cộng</td>
                <td className="td text-right text-base font-extrabold text-red-600">{formatMoney(order.totalAmount)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
