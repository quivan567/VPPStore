import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { orderApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import { ErrorState, Spinner } from '../../components/ui'
import { formatDateTime, formatMoney } from '../../utils/format'
import { PAYMENT_METHOD } from '../../utils/constants'

export default function OrderSuccessPage() {
  const { id } = useParams()
  const location = useLocation()
  const passed = location.state?.order
  const { data, loading, error, reload } = useAsync(() => (passed ? Promise.resolve(passed) : orderApi.myOrder(id)), [id])

  if (loading) return <Spinner className="py-24" />
  if (error || !data) return <ErrorState message={error} onRetry={reload} />
  const order = data

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto text-emerald-500" size={64} />
        <h1 className="mt-3 text-2xl font-bold text-slate-800">Đặt hàng thành công!</h1>
        <p className="mt-1 text-sm text-slate-500">Cảm ơn bạn đã mua sắm. Chúng tôi sẽ liên hệ xác nhận đơn hàng sớm nhất.</p>
        <p className="mt-4 inline-block rounded-lg bg-paper px-4 py-2 text-sm text-ink">
          Mã đơn hàng: <strong className="text-base">{order.orderCode}</strong>
        </p>

        <div className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200 text-left text-sm">
          <div className="grid gap-1 p-4 sm:grid-cols-[140px_1fr]">
            <span className="text-slate-500">Người nhận</span>
            <span className="font-medium">{order.recipientName} - {order.phone}</span>
            <span className="text-slate-500">Địa chỉ</span>
            <span>{order.shippingAddress}</span>
            <span className="text-slate-500">Ngày đặt</span>
            <span>{formatDateTime(order.orderDate)}</span>
            <span className="text-slate-500">Thanh toán</span>
            <span>
              {PAYMENT_METHOD[order.paymentMethod] ?? order.paymentMethod}
              {order.paymentMethod === 'VNPAY' && order.paymentStatus === 'PAID' && ' - Đã thanh toán'}
            </span>
          </div>
          <ul className="divide-y divide-slate-100">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="line-clamp-1">{i.productName} × {i.quantity}</span>
                <span className="font-medium">{formatMoney(i.subtotal)}</span>
              </li>
            ))}
          </ul>
          {Number(order.discountAmount) > 0 && (
            <div className="flex items-center justify-between px-4 pt-3 text-sm text-emerald-700">
              <span>Giảm giá {order.couponCode ? `(${order.couponCode})` : ''}</span>
              <span>-{formatMoney(order.discountAmount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between p-4">
            <span className="font-semibold">Tổng tiền</span>
            <span className="text-lg font-extrabold text-red-600">{formatMoney(order.totalAmount)}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to={`/account/orders/${order.id}`} className="btn-primary">
            Theo dõi đơn hàng
          </Link>
          <Link to="/products" className="btn-secondary">
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    </div>
  )
}
