import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { orderApi } from '../../../api'
import { useAsync } from '../../../components/useAsync'
import { EmptyState, ErrorState, OrderStatusBadge, PageHeader, Spinner } from '../../../components/ui'
import { ORDER_STATUS } from '../../../utils/constants'
import { formatDateTime, formatMoney } from '../../../utils/format'

export default function OrdersPage() {
  const { data, loading, error, reload } = useAsync(() => orderApi.myOrders(), [])
  const [filter, setFilter] = useState('ALL')

  const orders = data ?? []
  const list = filter === 'ALL' ? orders : orders.filter((o) => o.orderStatus === filter)
  const tabs = [{ key: 'ALL', label: 'Tất cả' }, ...Object.entries(ORDER_STATUS).map(([key, v]) => ({ key, label: v.label }))]

  return (
    <div>
      <PageHeader title="Đơn hàng của tôi" subtitle="Lịch sử các đơn hàng đã đặt và theo dõi trạng thái" />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const count = t.key === 'ALL' ? orders.length : orders.filter((o) => o.orderStatus === t.key).length
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition ${filter === t.key ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
            >
              {t.label} ({count})
            </button>
          )
        })}
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ClipboardList}
            title={orders.length === 0 ? 'Bạn chưa có đơn hàng nào' : 'Không có đơn hàng ở trạng thái này'}
            description={orders.length === 0 ? 'Hãy chọn sản phẩm và đặt đơn hàng đầu tiên của bạn.' : undefined}
            action={
              orders.length === 0 && (
                <Link to="/products" className="btn-primary">
                  Mua sắm ngay
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((o) => (
            <Link key={o.id} to={`/account/orders/${o.id}`} className="card block p-4 transition hover:border-blue-300 hover:shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{o.orderCode}</p>
                  <p className="text-xs text-slate-500">Đặt lúc {formatDateTime(o.orderDate)}</p>
                </div>
                <OrderStatusBadge status={o.orderStatus} />
              </div>
              <p className="mt-2 line-clamp-1 text-sm text-slate-600">
                {o.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ')}
              </p>
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
                <span className="text-slate-500">{o.totalQuantity} sản phẩm</span>
                <span className="font-bold text-red-600">{formatMoney(o.totalAmount)}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
