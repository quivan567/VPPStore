import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Download,
  Eye,
  Lock,
  LockOpen,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  Modal,
  PageHeader,
  Pagination,
  useDebounce,
} from '../../components/ui'
import { formatDate } from '../../utils/format'

function avatarLetter(name) {
  return (name || '?').trim().charAt(0).toUpperCase()
}

function StatusBadge({ active }) {
  return active ? (
    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-200">
      Đang hoạt động
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-200">
      Đã khóa
    </span>
  )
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

function StatCard({ icon: Icon, label, value, pct, tone, hint }) {
  const tones = {
    navy: 'bg-[#172B4D]/10 text-[#172B4D]',
    blue: 'bg-blue-100 text-[#2563EB]',
    green: 'bg-emerald-100 text-emerald-700',
    red: 'bg-red-100 text-red-600',
  }
  return (
    <div className="card flex items-start gap-4 p-4 sm:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={22} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-bold tabular-nums text-[#172B4D]">{value ?? '—'}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
        <PctBadge value={pct} />
      </div>
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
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

function LockModal({ user, onClose, onConfirm, loading }) {
  const [reason, setReason] = useState('')
  if (!user) return null
  return (
    <Modal
      open
      onClose={onClose}
      title="Khóa tài khoản khách hàng"
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Hủy
          </button>
          <button type="button" className="btn-danger" onClick={() => onConfirm(reason)} disabled={loading || !reason.trim()}>
            Xác nhận khóa tài khoản
          </button>
        </>
      }
    >
      <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
        Tài khoản bị khóa sẽ không thể đăng nhập hoặc đặt hàng. Hành động này có thể mở khóa lại sau.
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="grid grid-cols-[100px_1fr] gap-2">
          <dt className="text-slate-500">Họ tên</dt>
          <dd className="font-semibold text-slate-800">{user.fullName}</dd>
        </div>
        <div className="grid grid-cols-[100px_1fr] gap-2">
          <dt className="text-slate-500">Email</dt>
          <dd>{user.email}</dd>
        </div>
      </dl>
      <div className="mt-4">
        <Field label="Lý do khóa tài khoản" required hint="Lý do chỉ dùng để xác nhận thao tác, không lưu vào hệ thống.">
          <textarea
            className="input min-h-[88px]"
            value={reason}
            onChange={(e) => setReason(e.target.value.slice(0, 300))}
            placeholder="Ví dụ: Tài khoản có dấu hiệu gian lận / yêu cầu của khách..."
            aria-label="Lý do khóa tài khoản"
          />
        </Field>
      </div>
    </Modal>
  )
}

export default function UsersPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [selected, setSelected] = useState(() => new Set())

  const [locking, setLocking] = useState(null)
  const [unlocking, setUnlocking] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const nameQ = useDebounce(name)
  const emailQ = useDebounce(email)
  const phoneQ = useDebounce(phone)

  const stats = useAsync(() => adminApi.userStats(), [])
  const { data, loading, error, reload } = useAsync(
    () =>
      adminApi.users({
        name: nameQ || undefined,
        email: emailQ || undefined,
        phone: phoneQ || undefined,
        role: 'CUSTOMER',
        status: status === '' ? undefined : status,
        from: from || undefined,
        to: to || undefined,
        sort,
        page,
        size,
      }),
    [nameQ, emailQ, phoneQ, status, from, to, sort, page, size],
  )

  useEffect(() => setPage(0), [nameQ, emailQ, phoneQ, status, from, to, sort, size])
  useEffect(() => setSelected(new Set()), [data])

  const items = data?.content ?? []
  const allIds = items.map((u) => u.id)
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.has(id))
  const hasFilters = !!(name || email || phone || status !== '' || from || to || sort !== 'newest')

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(allIds))
  const toggleOne = (id) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const clearFilters = () => {
    setName('')
    setEmail('')
    setPhone('')
    setStatus('')
    setFrom('')
    setTo('')
    setSort('newest')
  }

  const exportCsv = () => {
    if (!items.length) {
      toast.error('Không có dữ liệu để xuất')
      return
    }
    const rows = [
      ['Mã KH', 'Họ tên', 'Email', 'SĐT', 'Ngày đăng ký', 'Số đơn', 'Trạng thái'],
      ...items.map((u) => [
        u.id,
        u.fullName,
        u.email,
        u.phone || '',
        u.createdAt,
        u.orderCount ?? 0,
        u.status ? 'Đang hoạt động' : 'Đã khóa',
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `khach-hang-trang-${(data?.page ?? 0) + 1}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Đã xuất danh sách khách hàng (trang hiện tại)')
  }

  const applyStatus = async (user, nextStatus) => {
    setBusy(true)
    try {
      await adminApi.setUserStatus(user.id, nextStatus)
      toast.success(nextStatus ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản')
      setLocking(null)
      setUnlocking(null)
      reload()
      stats.reload()
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await adminApi.deleteUser(deleting.id)
      toast.success('Đã xóa tài khoản')
      setDeleting(null)
      reload()
      stats.reload()
    } catch (e) {
      toast.error(errorMessage(e), { duration: 5000 })
    } finally {
      setBusy(false)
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
        <span className="font-medium text-slate-700">Quản lý khách hàng</span>
      </nav>

      <PageHeader
        title="Quản lý khách hàng"
        subtitle="Theo dõi tài khoản, trạng thái và lịch sử mua hàng của khách"
        actions={
          <button type="button" className="btn-secondary" onClick={exportCsv} disabled={!items.length}>
            <Download size={16} /> Xuất danh sách khách hàng
          </button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Tổng khách hàng" value={s?.totalCustomers} tone="navy" />
        <StatCard icon={UserPlus} label="Khách hàng mới" value={s?.newCustomers} pct={s?.newCustomersChangePct} tone="blue" hint="7 ngày gần đây" />
        <StatCard icon={UserCheck} label="Tài khoản đang hoạt động" value={s?.activeCustomers} tone="green" />
        <StatCard icon={UserX} label="Tài khoản bị khóa" value={s?.lockedCustomers} tone="red" />
      </div>

      <div className="card mb-4 space-y-3 p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Tìm theo họ tên..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="Tìm theo họ tên"
            />
          </div>
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Tìm theo email..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Tìm theo email"
            />
          </div>
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Tìm theo số điện thoại..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-label="Tìm theo số điện thoại"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="status-filter">
              Trạng thái tài khoản
            </label>
            <select id="status-filter" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Tất cả trạng thái</option>
              <option value="true">Đang hoạt động</option>
              <option value="false">Đã khóa</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="from-date">
              Đăng ký từ ngày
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
            <label className="label" htmlFor="sort-users">
              Sắp xếp
            </label>
            <select id="sort-users" className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Đăng ký mới nhất</option>
              <option value="oldest">Đăng ký cũ nhất</option>
              <option value="name">Theo tên A → Z</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-500">
            {data ? `${data.totalElements} khách hàng phù hợp` : ''}
          </p>
          {hasFilters && (
            <button type="button" className="btn-ghost text-slate-500" onClick={clearFilters}>
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/80 px-4 py-3">
          <p className="text-sm font-medium text-[#172B4D]">Đã chọn {selected.size} khách hàng</p>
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
          <EmptyState
            icon={Users}
            title={hasFilters ? 'Không tìm thấy khách hàng' : 'Chưa có khách hàng'}
            description={hasFilters ? 'Thử đổi bộ lọc hoặc từ khóa tìm kiếm.' : 'Khách hàng sẽ xuất hiện khi có tài khoản đăng ký.'}
            action={
              hasFilters ? (
                <button type="button" className="btn-secondary btn-sm" onClick={clearFilters}>
                  Xóa bộ lọc
                </button>
              ) : null
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[1000px]">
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
                    <th className="th">Mã KH</th>
                    <th className="th">Khách hàng</th>
                    <th className="th">Email</th>
                    <th className="th">Số điện thoại</th>
                    <th className="th">Ngày đăng ký</th>
                    <th className="th text-right">Tổng đơn</th>
                    <th className="th">Trạng thái</th>
                    <th className="th text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((u) => (
                    <tr key={u.id} className={`transition hover:bg-slate-50/80 ${selected.has(u.id) ? 'bg-blue-50/40' : ''}`}>
                      <td className="td">
                        <input
                          type="checkbox"
                          checked={selected.has(u.id)}
                          onChange={() => toggleOne(u.id)}
                          aria-label={`Chọn ${u.fullName}`}
                          className="h-4 w-4 rounded border-slate-300 text-ink focus:ring-ink/30"
                        />
                      </td>
                      <td className="td font-mono text-slate-500">#{u.id}</td>
                      <td className="td">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#172B4D]/10 text-sm font-bold text-[#172B4D]">
                            {avatarLetter(u.fullName)}
                          </span>
                          <Link to={`/admin/users/${u.id}`} className="font-medium text-slate-800 hover:text-[#2563EB] hover:underline">
                            {u.fullName}
                          </Link>
                        </div>
                      </td>
                      <td className="td">{u.email}</td>
                      <td className="td">{u.phone || '—'}</td>
                      <td className="td whitespace-nowrap text-slate-600">{formatDate(u.createdAt)}</td>
                      <td className="td text-right tabular-nums font-semibold">{u.orderCount ?? 0}</td>
                      <td className="td">
                        <StatusBadge active={u.status} />
                      </td>
                      <td className="td">
                        <div className="flex justify-end gap-1">
                          <Link to={`/admin/users/${u.id}`} className="btn-ghost btn-sm" title="Xem chi tiết" aria-label="Xem chi tiết">
                            <Eye size={16} />
                          </Link>
                          {u.status ? (
                            <button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => setLocking(u)} title="Khóa tài khoản" aria-label="Khóa tài khoản">
                              <Lock size={16} />
                            </button>
                          ) : (
                            <button type="button" className="btn-ghost btn-sm text-emerald-600" onClick={() => setUnlocking(u)} title="Mở khóa" aria-label="Mở khóa">
                              <LockOpen size={16} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-ghost btn-sm text-red-600 disabled:opacity-30"
                            disabled={(u.orderCount ?? 0) > 0}
                            onClick={() => setDeleting(u)}
                            title={(u.orderCount ?? 0) > 0 ? 'Không thể xóa khi đã có đơn hàng' : 'Xóa tài khoản'}
                            aria-label="Xóa tài khoản"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {items.map((u) => (
                <div key={u.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selected.has(u.id)}
                      onChange={() => toggleOne(u.id)}
                      className="mt-1 h-4 w-4 rounded border-slate-300"
                      aria-label={`Chọn ${u.fullName}`}
                    />
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#172B4D]/10 text-sm font-bold text-[#172B4D]">
                      {avatarLetter(u.fullName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/admin/users/${u.id}`} className="font-semibold text-slate-800 hover:text-[#2563EB]">
                          {u.fullName}
                        </Link>
                        <StatusBadge active={u.status} />
                      </div>
                      <p className="mt-0.5 truncate text-sm text-slate-500">{u.email}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        #{u.id} · {u.phone || 'Chưa có SĐT'} · {u.orderCount ?? 0} đơn · {formatDate(u.createdAt)}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link to={`/admin/users/${u.id}`} className="btn-secondary btn-sm">
                          <Eye size={14} /> Chi tiết
                        </Link>
                        {u.status ? (
                          <button type="button" className="btn-secondary btn-sm text-red-600" onClick={() => setLocking(u)}>
                            <Lock size={14} /> Khóa
                          </button>
                        ) : (
                          <button type="button" className="btn-secondary btn-sm text-emerald-600" onClick={() => setUnlocking(u)}>
                            <LockOpen size={14} /> Mở khóa
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
        <div className="flex flex-wrap items-center gap-3">
          <p>
            {data
              ? `Hiển thị ${items.length} / ${data.totalElements} khách · Trang ${(data.page ?? 0) + 1}/${Math.max(data.totalPages, 1)}`
              : ''}
          </p>
          <label className="flex items-center gap-2">
            <span>Mỗi trang</span>
            <select className="input w-auto py-1.5" value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label="Số dòng mỗi trang">
              {[10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={setPage} />
      </div>

      <LockModal user={locking} onClose={() => setLocking(null)} loading={busy} onConfirm={() => applyStatus(locking, false)} />

      <ConfirmDialog
        open={!!unlocking}
        title="Mở khóa tài khoản"
        message={`Mở khóa tài khoản "${unlocking?.fullName}" (${unlocking?.email})? Khách hàng sẽ đăng nhập và đặt hàng được trở lại.`}
        confirmText="Mở khóa tài khoản"
        loading={busy}
        onClose={() => setUnlocking(null)}
        onConfirm={() => applyStatus(unlocking, true)}
      />

      <ConfirmDialog
        open={!!deleting}
        title="Xóa tài khoản khách hàng"
        message={`Xóa "${deleting?.fullName}" (${deleting?.email})? Chỉ xóa được khi khách chưa từng đặt hàng.`}
        confirmText="Xóa tài khoản"
        danger
        loading={busy}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
