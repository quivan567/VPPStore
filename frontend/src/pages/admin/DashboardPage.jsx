import { Link } from 'react-router-dom'
import { Boxes, ClipboardList, Clock, Tags, Users, Wallet } from 'lucide-react'
import { adminApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import { ErrorState, OrderStatusBadge, PageHeader, Spinner } from '../../components/ui'
import { ORDER_STATUS } from '../../utils/constants'
import { customerOrderStage } from '../../utils/customerOrder'
import { useAdminOrderRefresh } from './useAdminOrderRefresh'
import { formatDate, formatDateTime, formatMoney } from '../../utils/format'

function Stat({ icon: Icon, label, value, tone, to }) {
  const tones = {
    blue: 'bg-blue-100 text-blue-600',
    violet: 'bg-violet-100 text-violet-600',
    emerald: 'bg-emerald-100 text-emerald-600',
    amber: 'bg-amber-100 text-amber-600',
    rose: 'bg-rose-100 text-rose-600',
    indigo: 'bg-indigo-100 text-indigo-600',
  }
  return (
    <Link to={to} className="card flex items-center gap-4 p-4 transition hover:shadow-md">
      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={24} />
      </span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
      </div>
    </Link>
  )
}

export default function DashboardPage() {
  const { data: d, loading, error, reload } = useAsync(() => adminApi.dashboard(), [])
  useAdminOrderRefresh(reload, true)

  if (loading) return <Spinner className="py-24" label="Đang tải số liệu..." />
  if (error || !d) return <ErrorState message={error} onRetry={reload} />

  const days = d.revenueLast7Days ?? []
  const maxRev = Math.max(...days.map((x) => x.revenue), 1)
  const statusEntries = Object.entries(ORDER_STATUS)
  const totalOrders = Math.max(d.totalOrders, 1)

  return (
    <div>
      <PageHeader title="Tổng quan" subtitle="Số liệu hoạt động của cửa hàng" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat icon={Boxes} label="Sản phẩm" value={d.totalProducts} tone="blue" to="/admin/products" />
        <Stat icon={Tags} label="Loại sản phẩm" value={d.totalCategories} tone="violet" to="/admin/categories" />
        <Stat icon={Users} label="Khách hàng" value={d.totalUsers} tone="emerald" to="/admin/users" />
        <Stat icon={ClipboardList} label="Tổng đơn hàng" value={d.totalOrders} tone="indigo" to="/admin/orders" />
        <Stat icon={Clock} label="Đơn cần duyệt" value={d.awaitingApprovalOrders} tone="amber" to="/admin/orders?awaitingApproval=true" />
        <Stat icon={Wallet} label="Doanh thu (đơn hoàn thành)" value={formatMoney(d.revenue)} tone="rose" to="/admin/orders" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <h2 className="mb-1 text-base font-semibold text-slate-800">Doanh thu 7 ngày gần đây</h2>
          <p className="mb-4 text-xs text-slate-500">Không tính đơn đã hủy</p>
          <div className="flex h-48 items-end gap-2 sm:gap-4" role="img" aria-label="Biểu đồ doanh thu 7 ngày">
            {days.map((x) => (
              <div key={x.date} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-slate-500">{x.revenue ? `${Math.round(x.revenue / 1000)}k` : ''}</span>
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-ink to-ink-soft transition-all"
                  style={{ height: `${Math.max((x.revenue / maxRev) * 140, x.revenue ? 4 : 2)}px`, opacity: x.revenue ? 1 : 0.25 }}
                  title={`${formatDate(x.date)}: ${formatMoney(x.revenue)}`}
                />
                <span className="text-[10px] text-slate-500">{formatDate(x.date).slice(0, 5)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 text-base font-semibold text-slate-800">Đơn hàng theo trạng thái</h2>
          <ul className="space-y-3">
            {statusEntries.map(([key, s]) => {
              const count = d.ordersByStatus?.[key] ?? 0
              return (
                <li key={key}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-600">{key === 'PENDING' ? 'Đơn mới' : s.label}</span>
                    <span className="font-semibold">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${(count / totalOrders) * 100}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <h2 className="text-base font-semibold text-slate-800">Đơn hàng mới nhất</h2>
            <Link to="/admin/orders" className="text-sm font-medium text-ink hover:underline">Xem tất cả</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {(d.recentOrders ?? []).map((o) => (
              <li key={o.id}>
                <Link to={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">{o.orderCode}</p>
                    <p className="truncate text-xs text-slate-500">{o.customerName} • {formatDateTime(o.orderDate)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-red-600">{formatMoney(o.totalAmount)}</p>
                    <OrderStatusBadge status={o.orderStatus} awaitingPayment={customerOrderStage(o) === 'WAITING_PAYMENT'} />
                  </div>
                </Link>
              </li>
            ))}
            {(d.recentOrders ?? []).length === 0 && <li className="px-5 py-8 text-center text-sm text-slate-500">Chưa có đơn hàng</li>}
          </ul>
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <h2 className="text-base font-semibold text-slate-800">Sản phẩm sắp hết hàng</h2>
            <Link to="/admin/products" className="text-sm font-medium text-ink hover:underline">Quản lý</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {(d.lowStockProducts ?? []).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <p className="min-w-0 truncate text-sm text-slate-800">{p.name}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.quantity === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>
                  {p.quantity === 0 ? 'Hết hàng' : `Còn ${p.quantity}`}
                </span>
              </li>
            ))}
            {(d.lowStockProducts ?? []).length === 0 && <li className="px-5 py-8 text-center text-sm text-slate-500">Tồn kho đều ổn</li>}
          </ul>
        </section>
      </div>
    </div>
  )
}
