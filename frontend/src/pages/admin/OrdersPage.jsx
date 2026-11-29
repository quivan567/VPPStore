import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Eye,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  OrderStatusBadge,
  PageHeader,
  PaymentBadge,
  Pagination,
  useDebounce,
} from '../../components/ui'
import { ORDER_STATUS, ORDER_TRANSITIONS, PAYMENT_STATUS } from '../../utils/constants'
import { formatDateTime, formatMoney } from '../../utils/format'

function avatarLetter(name) {
  return (name || '?').trim().charAt(0).toUpperCase()
}

function PctBadge({ value }) {
  if (value == null) return null
  const up = value >= 0
  const Icon = up ? TrendingUp : TrendingDown
  return (
    <span className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${up ? 'text-emerald-600' : 'text-red-500'}`}>
      <Icon size={12} />
      {up ? '+' : ''}
      {value}% so với 7 ngày trước
    </span>
  )
}

function StatCard({ icon: Icon, label, value, pct, tone }) {
  const tones = {
    navy: 'bg-[#172B4D]/10 text-[#172B4D]',
    amber: 'bg-amber-100 text-amber-700',
    blue: 'bg-blue-100 text-[#2563EB]',
    green: 'bg-emerald-100 text-emerald-700',
  }
  return (
    <div className="card flex items-start gap-4 p-4 sm:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={22} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-bold tabular-nums text-[#172B4D]">{value ?? '—'}</p>
        <PctBadge value={pct} />
      </div>
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <div className="h-10 w-10 rounded-full bg-slate-100" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3 w-1/3 rounded bg-slate-100" />
            <div className="h-3 w-1/2 rounded bg-slate-50" />
          </div>
          <div className="h-3 w-20 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  )
}

function commonNextStatus(statuses) {
  if (!statuses.length) return null
  const sets = statuses.map((s) => new Set(ORDER_TRANSITIONS[s] ?? []))
  const first = [...sets[0]]
  const shared = first.filter((st) => sets.every((set) => set.has(st)))
  return shared.length === 1 ? shared[0] : shared.includes('CONFIRMED') ? 'CONFIRMED' : shared[0] ?? null
}

export default function OrdersPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(() => new Set())
  const [bulkTarget, setBulkTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const q = useDebounce(search)
  const stats = useAsync(() => adminApi.orderStats(), [])
  const { data, loading, error, reload } = useAsync(
    () =>
      adminApi.orders({
        q,
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
        from: from || undefined,
        to: to || undefined,
        sort,
        page,
        size: 10,
      }),
    [q, status, paymentStatus, from, to, sort, page],
  )

  useEffect(() => setPage(0), [q, status, paymentStatus, from, to, sort])
  useEffect(() => setSelected(new Set()), [data])

  const items = data?.content ?? []
  const allIds = items.map((o) => o.id)
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.has(id))
  const someSelected = selected.size > 0

  const selectedOrders = useMemo(() => items.filter((o) => selected.has(o.id)), [items, selected])
  const bulkStatus = useMemo(() => commonNextStatus(selectedOrders.map((o) => o.orderStatus)), [selectedOrders])

  const toggleAll = () => {
    if (allSelected) setSelected(new Set())
    else setSelected(new Set(allIds))
  }

  const toggleOne = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const exportCsv = () => {
    if (!items.length) {
      toast.error('Không có dữ liệu để xuất')
      return
    }
    const rows = [
      ['Mã đơn', 'Khách hàng', 'Email', 'SĐT', 'Ngày đặt', 'Tổng tiền', 'Thanh toán', 'TT thanh toán', 'Trạng thái'],
      ...items.map((o) => [
        o.orderCode,
        o.customerName || o.recipientName,
        o.customerEmail || '',
        o.phone,
        o.orderDate,
        o.totalAmount,
        o.paymentMethod,
        PAYMENT_STATUS[o.paymentStatus]?.label ?? o.paymentStatus,
        ORDER_STATUS[o.orderStatus]?.label ?? o.orderStatus,
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `don-hang-trang-${(data?.page ?? 0) + 1}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Đã xuất file CSV trang hiện tại')
  }

  const applyBulk = async () => {
    if (!bulkTarget) return
    setBusy(true)
    let ok = 0
    let fail = 0
    try {
      for (const o of selectedOrders) {
        const allowed = ORDER_TRANSITIONS[o.orderStatus] ?? []
        if (!allowed.includes(bulkTarget)) {
          fail += 1
          continue
        }
        try {
          await adminApi.setOrderStatus(o.id, bulkTarget)
          ok += 1
        } catch {
          fail += 1
        }
      }
      if (ok) toast.success(`Đã cập nhật ${ok} đơn sang "${ORDER_STATUS[bulkTarget].label}"`)
      if (fail) toast.error(`${fail} đơn không thể cập nhật`)
      setSelected(new Set())
      reload()
      stats.reload()
    } finally {
      setBusy(false)
      setBulkTarget(null)
    }
  }

  const s = stats.data

  return (
    <div>
      <nav className="mb-2 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/admin" className="hover:text-ink hover:underline">
          Trang chủ
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-slate-700">Quản lý đơn hàng</span>
      </nav>

      <PageHeader
        title="Quản lý đơn hàng"
        subtitle="Theo dõi, lọc và cập nhật trạng thái đơn hàng"
        actions={
          <button type="button" className="btn-secondary" onClick={exportCsv} disabled={!items.length}>
            <Download size={16} /> Xuất CSV
          </button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShoppingBag} label="Tổng đơn hàng" value={s?.totalOrders} pct={s?.totalChangePct} tone="navy" />
        <StatCard icon={Clock} label="Chờ xác nhận" value={s?.pendingOrders} pct={s?.pendingChangePct} tone="amber" />
        <StatCard icon={Package} label="Đang xử lý" value={s?.processingOrders} pct={s?.processingChangePct} tone="blue" />
        <StatCard icon={CheckCircle2} label="Đã giao thành công" value={s?.completedOrders} pct={s?.completedChangePct} tone="green" />
      </div>

      <div className="card mb-4 space-y-3 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px]">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Tìm mã đơn, tên khách, SĐT, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Tìm kiếm đơn hàng"
            />
          </div>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái đơn">
            <option value="">Mọi trạng thái đơn</option>
            {Object.entries(ORDER_STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            aria-label="Lọc trạng thái thanh toán"
          >
            <option value="">Mọi TT thanh toán</option>
            {Object.entries(PAYMENT_STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="from-date">
              Từ ngày
            </label>
            <input id="from-date" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="to-date">
              Đến ngày
            </label>
            <input id="to-date" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="sort-orders">
              Sắp xếp
            </label>
            <select id="sort-orders" className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
              <option value="amount_desc">Giá trị cao → thấp</option>
              <option value="amount_asc">Giá trị thấp → cao</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              className="btn-ghost w-full text-slate-500"
              onClick={() => {
                setSearch('')
                setStatus('')
                setPaymentStatus('')
                setFrom('')
                setTo('')
                setSort('newest')
              }}
            >
              Xóa bộ lọc
            </button>
          </div>
        </div>
      </div>

      {someSelected && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/80 px-4 py-3">
          <p className="text-sm font-medium text-[#172B4D]">Đã chọn {selected.size} đơn</p>
          <select
            className="input w-auto min-w-[200px] bg-white"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) setBulkTarget(e.target.value)
              e.target.value = ''
            }}
            aria-label="Cập nhật hàng loạt"
          >
            <option value="">Cập nhật trạng thái...</option>
            {(bulkStatus
              ? [bulkStatus]
              : [...new Set(selectedOrders.flatMap((o) => ORDER_TRANSITIONS[o.orderStatus] ?? []))]
            ).map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS[st].label}
              </option>
            ))}
          </select>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setSelected(new Set())}>
            Bỏ chọn
          </button>
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState icon={ClipboardList} title="Không có đơn hàng nào" description="Thử đổi bộ lọc hoặc từ khóa tìm kiếm." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">
              <thead className="border-b border-slate-200 bg-slate-50/80">
                <tr>
                  <th className="th w-12">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Chọn tất cả trên trang"
                      className="h-4 w-4 rounded border-slate-300 text-ink focus:ring-ink/30"
                    />
                  </th>
                  <th className="th">Mã đơn hàng</th>
                  <th className="th">Khách hàng</th>
                  <th className="th">Ngày đặt hàng</th>
                  <th className="th text-right">Tổng tiền</th>
                  <th className="th">P.thức TT</th>
                  <th className="th">TT thanh toán</th>
                  <th className="th">Trạng thái đơn</th>
                  <th className="th text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((o) => {
                  const name = o.customerName || o.recipientName
                  return (
                    <tr key={o.id} className={`transition hover:bg-slate-50/80 ${selected.has(o.id) ? 'bg-blue-50/40' : ''}`}>
                      <td className="td">
                        <input
                          type="checkbox"
                          checked={selected.has(o.id)}
                          onChange={() => toggleOne(o.id)}
                          aria-label={`Chọn đơn ${o.orderCode}`}
                          className="h-4 w-4 rounded border-slate-300 text-ink focus:ring-ink/30"
                        />
                      </td>
                      <td className="td">
                        <Link to={`/admin/orders/${o.id}`} className="font-semibold text-[#2563EB] hover:underline">
                          {o.orderCode}
                        </Link>
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#172B4D]/10 text-sm font-bold text-[#172B4D]">
                            {avatarLetter(name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-800">{name}</p>
                            <p className="truncate text-xs text-slate-500">{o.customerEmail || o.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td whitespace-nowrap text-slate-600">{formatDateTime(o.orderDate)}</td>
                      <td className="td text-right font-bold tabular-nums text-slate-900">{formatMoney(o.totalAmount)}</td>
                      <td className="td text-slate-600">{o.paymentMethod === 'COD' ? 'COD' : o.paymentMethod}</td>
                      <td className="td">
                        <PaymentBadge status={o.paymentStatus} />
                      </td>
                      <td className="td">
                        <OrderStatusBadge status={o.orderStatus} />
                      </td>
                      <td className="td text-right">
                        <Link
                          to={`/admin/orders/${o.id}`}
                          className="btn-ghost btn-sm inline-flex"
                          aria-label={`Xem chi tiết đơn ${o.orderCode}`}
                        >
                          <Eye size={16} /> Chi tiết
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
        <p>
          {data
            ? `Hiển thị ${items.length} / ${data.totalElements} đơn · Trang ${(data.page ?? 0) + 1}/${Math.max(data.totalPages, 1)}`
            : ''}
        </p>
        <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={setPage} />
      </div>

      <ConfirmDialog
        open={!!bulkTarget}
        title="Cập nhật hàng loạt"
        message={
          bulkTarget === 'CANCELLED'
            ? `Hủy ${selected.size} đơn đã chọn? Tồn kho sẽ được hoàn lại.`
            : `Chuyển ${selected.size} đơn sang "${ORDER_STATUS[bulkTarget]?.label}"?`
        }
        danger={bulkTarget === 'CANCELLED'}
        loading={busy}
        confirmText={busy ? 'Đang cập nhật...' : 'Cập nhật'}
        onClose={() => setBulkTarget(null)}
        onConfirm={applyBulk}
      />
      {busy && (
        <div className="pointer-events-none fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-lg bg-[#172B4D] px-3 py-2 text-sm text-white shadow-lg">
          <Loader2 className="animate-spin" size={16} /> Đang xử lý...
        </div>
      )}
    </div>
  )
}
