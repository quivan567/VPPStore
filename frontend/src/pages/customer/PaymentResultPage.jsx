import { Link, useLocation } from 'react-router-dom'
import { CheckCircle2, XCircle } from 'lucide-react'
import { paymentApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import { ErrorState, Spinner } from '../../components/ui'
import PayVnpayButton from '../../components/PayVnpayButton'
import { useAuth } from '../../context/AuthContext'

/**
 * VNPay chuyen khach ve day: /payment/vnpay-return?vnp_Amount=...&vnp_SecureHash=...
 * Gui nguyen query string cho backend kiem chu ky + cap nhat don, roi hien ket qua.
 */
export default function PaymentResultPage() {
  const { search } = useLocation()
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsync(() => paymentApi.vnpayReturn(search), [search])

  if (loading) return <Spinner className="py-24" label="Đang xác minh kết quả thanh toán…" />
  if (error || !data) return <ErrorState message={error ?? 'Không đọc được kết quả thanh toán'} onRetry={reload} />

  const ok = data.success
  return (
    <div className="mx-auto max-w-xl">
      <div className="card p-6 text-center sm:p-8">
        {ok ? (
          <CheckCircle2 className="mx-auto text-emerald-500" size={64} />
        ) : (
          <XCircle className="mx-auto text-red-500" size={64} />
        )}
        <h1 className="mt-3 text-2xl font-bold text-slate-800">
          {ok ? 'Thanh toán thành công!' : 'Thanh toán chưa thành công'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {ok ? 'Đơn hàng đã thanh toán qua VNPay. Mở chi tiết để xem tình trạng xử lý và chứng từ của đơn.' : data.message}
        </p>
        {data.orderCode && (
          <p className="mt-4 inline-block rounded-lg bg-paper px-4 py-2 text-sm text-ink">
            Mã đơn hàng: <strong className="text-base">{data.orderCode}</strong>
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!ok && data.orderId && user && <PayVnpayButton orderId={data.orderId}>Thanh toán lại</PayVnpayButton>}
          {data.orderId && user && (
            <Link to={`/account/orders/${data.orderId}`} className={ok ? 'btn-primary' : 'btn-secondary'}>
              Xem đơn hàng
            </Link>
          )}
          <Link to="/products" className="btn-secondary">
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    </div>
  )
}
