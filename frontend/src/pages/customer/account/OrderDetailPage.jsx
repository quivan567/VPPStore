import { Link, useParams } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { orderApi } from '../../../api'
import CancelOrderButton from '../../../components/CancelOrderButton'
import { useAsync } from '../../../components/useAsync'
import OrderTracker from '../../../components/OrderTracker'
import { ErrorState, PaymentBadge, Spinner } from '../../../components/ui'
import { formatDateTime, formatMoney } from '../../../utils/format'
import { PAYMENT_METHOD } from '../../../utils/constants'
import { CUSTOMER_ORDER_STAGES, customerOrderDocument, customerOrderStage, isPaidVnpayOrder } from '../../../utils/customerOrder'
import PaymentCountdown from '../../../components/PaymentCountdown'
import PayVnpayButton from '../../../components/PayVnpayButton'
import { useOrderRealtimeRefresh } from '../../../features/notifications/useOrderRealtimeRefresh'
import { usePaymentCountdown } from '../../../features/payment/usePaymentCountdown'
import { usePaymentExpiryRefresh } from '../../../features/payment/usePaymentExpiryRefresh'

export default function OrderDetailPage() {
  const { id } = useParams()
  const { data: order, loading, error, reload, setData } = useAsync(() => orderApi.myOrder(id), [id])
  usePaymentExpiryRefresh(Date.parse(order?.paymentDeadline), reload)
  useOrderRealtimeRefresh(reload, { orderId: id })
  const remaining = usePaymentCountdown(order?.paymentDeadline)

  if (loading) return <Spinner className="py-20" label="Đang tải chi tiết đơn hàng…" />
  if (error || !order) return <ErrorState message={error ?? 'Không tìm thấy đơn hàng'} onRetry={reload} />
  const stage = customerOrderStage(order)
  const status = CUSTOMER_ORDER_STAGES[stage]
  const document = customerOrderDocument(order)
  const canViewInvoice = document?.path === 'invoice'
  const invoiceHint = stage === 'CANCELLED'
    ? 'Đơn đã hủy nên không thể xuất hóa đơn.'
    : stage === 'WAITING_PAYMENT'
      ? 'Hóa đơn có sau khi thanh toán và cửa hàng xác nhận đơn.'
      : order.paymentMethod === 'COD' && order.paymentStatus !== 'PAID'
        ? 'Hóa đơn có sau khi cửa hàng xác nhận đơn và ghi nhận đã thu tiền.'
        : 'Hóa đơn có sau khi cửa hàng xác nhận đơn.'
  const refresh = () => reload({ quiet: true })
  const onCancelled = (updated) => {
    setData(updated)
    refresh()
  }

  return (
    <div>
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Đơn hàng {order.orderCode}</h2>
            <p className="text-sm text-slate-500">Đặt lúc {formatDateTime(order.orderDate)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-md px-3 py-1.5 text-sm font-semibold ${status?.style ?? 'bg-slate-100 text-slate-700'}`}>
              {status?.label ?? 'Đang cập nhật'}
            </span>
            <CancelOrderButton key={order.id} order={order} onCancelled={onCancelled} onRefresh={refresh} />
          </div>
        </div>
        <section className="mt-4 border-t border-slate-100 pt-4" aria-labelledby="order-progress">
          <h2 id="order-progress" className="font-semibold text-ink">Tiến trình đơn hàng</h2>
          {status?.description && <p className="mt-1 text-sm text-slate-600">{status.description}</p>}
          {stage !== 'CANCELLED' && <OrderTracker stage={stage} online={order.paymentMethod === 'VNPAY'} />}
        </section>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="card min-w-0 wrap-anywhere p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Thông tin nhận hàng</h2>
          <p className="text-sm font-medium text-slate-800">{order.recipientName}</p>
          <p className="text-sm text-slate-600">{order.phone}</p>
          <p className="text-sm text-slate-600">{order.shippingAddress}</p>
          {order.note && <p className="mt-2 text-sm italic text-slate-500">Ghi chú: {order.note}</p>}
        </div>
        <div className="card min-w-0 p-5">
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
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {!canViewInvoice && (
              <button type="button" disabled className="btn-secondary btn-sm disabled:hover:bg-white" aria-describedby="invoice-unavailable">
                <FileText size={15} aria-hidden="true" /> Xem hóa đơn
              </button>
            )}
            {document && (
              <a
                href={`/api/orders/my/${order.id}/${document.path}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary btn-sm"
              >
                <FileText size={15} aria-hidden="true" /> {document.label}
              </a>
            )}
          </div>
          {!canViewInvoice && (
            <p id="invoice-unavailable" className="mt-2 text-xs text-slate-600">{invoiceHint}</p>
          )}
          {stage === 'CANCELLED' && isPaidVnpayOrder(order) && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Đơn đã thanh toán qua VNPay. Vui lòng liên hệ cửa hàng để được hỗ trợ hoàn tiền.
            </p>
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
