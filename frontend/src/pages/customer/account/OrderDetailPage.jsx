import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { orderApi } from '../../../api'
import { useAsync } from '../../../components/useAsync'
import OrderTracker from '../../../components/OrderTracker'
import { ErrorState, OrderStatusBadge, PaymentBadge, Spinner } from '../../../components/ui'
import { formatDateTime, formatMoney } from '../../../utils/format'
import { PAYMENT_METHOD } from '../../../utils/constants'
import PayVnpayButton from '../../../components/PayVnpayButton'

export default function OrderDetailPage() {
  const { id } = useParams()
  const { data: order, loading, error, reload } = useAsync(() => orderApi.myOrder(id), [id])

  if (loading) return <Spinner className="py-20" />
  if (error || !order) return <ErrorState message={error ?? 'Không tìm thấy đơn hàng'} onRetry={reload} />

  return (
    <div>
      <Link to="/account/orders" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink hover:underline">
        <ArrowLeft size={16} /> Quay lại danh sách đơn hàng
      </Link>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-slate-800">Đơn hàng {order.orderCode}</h1>
            <p className="text-sm text-slate-500">Đặt lúc {formatDateTime(order.orderDate)}</p>
          </div>
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.orderStatus} />
            <PaymentBadge status={order.paymentStatus} />
          </div>
        </div>
        <div className="mt-6">
          <OrderTracker status={order.orderStatus} />
        </div>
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
          <p className="text-sm text-slate-800">{PAYMENT_METHOD[order.paymentMethod] ?? order.paymentMethod}</p>
          <p className="mt-1 text-sm text-slate-600">
            Tổng tiền: <strong className="text-red-600">{formatMoney(order.totalAmount)}</strong>
          </p>
          {order.paymentMethod === 'VNPAY' && order.paymentStatus === 'UNPAID' && order.orderStatus === 'PENDING' && (
            <div className="mt-3">
              <p className="mb-2 text-xs text-amber-700">Đơn chưa được thanh toán. Đơn sẽ tự hủy nếu không thanh toán trong 30 phút kể từ khi đặt.</p>
              <PayVnpayButton orderId={order.id} />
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
