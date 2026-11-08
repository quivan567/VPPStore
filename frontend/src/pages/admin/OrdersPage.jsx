import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, Eye, Search } from 'lucide-react'
import { adminApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import { EmptyState, ErrorState, OrderStatusBadge, PageHeader, PaymentBadge, Pagination, Spinner, useDebounce } from '../../components/ui'
import { ORDER_STATUS } from '../../utils/constants'
import { formatDateTime, formatMoney } from '../../utils/format'

export default function OrdersPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const q = useDebounce(search)
  const { data, loading, error, reload } = useAsync(() => adminApi.orders({ q, status: status || undefined, page, size: 10 }), [q, status, page])

  useEffect(() => setPage(0), [q, status])
  const items = data?.content ?? []

  return (
    <div>
      <PageHeader title="Quản lý đơn hàng" subtitle="Danh sách đơn hàng sắp xếp theo ngày mua (mới nhất trước)" />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Tìm theo mã đơn, tên người nhận, số điện thoại, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc theo trạng thái">
          <option value="">Mọi trạng thái</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner className="py-16" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState icon={ClipboardList} title="Không có đơn hàng nào" description="Thử đổi bộ lọc hoặc từ khóa tìm kiếm." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">Mã đơn</th>
                  <th className="th">Ngày đặt</th>
                  <th className="th">Khách hàng</th>
                  <th className="th text-right">Tổng tiền</th>
                  <th className="th">Thanh toán</th>
                  <th className="th">Trạng thái</th>
                  <th className="th text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="td font-semibold text-slate-800">
                      <Link to={`/admin/orders/${o.id}`} className="hover:text-ink hover:underline">{o.orderCode}</Link>
                    </td>
                    <td className="td whitespace-nowrap">{formatDateTime(o.orderDate)}</td>
                    <td className="td">
                      <p className="font-medium text-slate-800">{o.recipientName}</p>
                      <p className="text-xs text-slate-500">{o.phone}</p>
                    </td>
                    <td className="td text-right font-bold text-red-600">{formatMoney(o.totalAmount)}</td>
                    <td className="td"><PaymentBadge status={o.paymentStatus} /></td>
                    <td className="td"><OrderStatusBadge status={o.orderStatus} /></td>
                    <td className="td text-right">
                      <Link to={`/admin/orders/${o.id}`} className="btn-ghost btn-sm" aria-label={`Xem chi tiết đơn ${o.orderCode}`}><Eye size={16} /></Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={setPage} />
    </div>
  )
}
