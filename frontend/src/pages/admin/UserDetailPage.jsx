import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Eye,
  Loader2,
  Lock,
  LockOpen,
  Mail,
  MapPin,
  Package,
  Phone,
  ShoppingBag,
  Trash2,
  User,
  Wallet,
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
  OrderStatusBadge,
  PaymentBadge,
  Spinner,
} from '../../components/ui'
import { formatDate, formatDateTime, formatMoney } from '../../utils/format'
import { customerOrderStage } from '../../utils/customerOrder'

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

function StatCard({ icon: Icon, label, value, tone }) {
  const tones = {
    navy: 'bg-ink/10 text-ink',
    green: 'bg-emerald-100 text-emerald-700',
    blue: 'bg-blue-100 text-ink-soft',
    amber: 'bg-amber-100 text-amber-700',
  }
  return (
    <div className="card flex items-start gap-4 p-4 sm:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={22} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-0.5 text-xl font-bold tabular-nums text-ink sm:text-2xl">{value}</p>
      </div>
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
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Hủy
          </button>
          <button type="button" className="btn-danger" disabled={loading || !reason.trim()} onClick={() => onConfirm(reason)}>
            {loading && <Loader2 className="animate-spin" size={16} />}
            Xác nhận khóa tài khoản
          </button>
        </>
      }
    >
      <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800">
        Khách hàng sẽ không thể đăng nhập hoặc đặt hàng cho đến khi được mở khóa.
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="grid grid-cols-[90px_1fr] gap-2">
          <dt className="text-slate-500">Họ tên</dt>
          <dd className="font-semibold">{user.fullName}</dd>
        </div>
        <div className="grid grid-cols-[90px_1fr] gap-2">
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
            placeholder="Nhập lý do khóa tài khoản..."
          />
        </Field>
      </div>
    </Modal>
  )
}

export default function AdminUserDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: user, loading, error, reload, setData } = useAsync(() => adminApi.user(id), [id])
  const [lockOpen, setLockOpen] = useState(false)
  const [unlockOpen, setUnlockOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  if (loading) return <Spinner className="py-24" label="Đang tải hồ sơ khách hàng..." />
  if (error || !user) return <ErrorState message={error ?? 'Không tìm thấy khách hàng'} onRetry={reload} />

  const orders = user.orders ?? []
  const addresses = user.addresses ?? []
  const recentCompleted = orders.filter((o) => o.orderStatus === 'COMPLETED').slice(0, 3)
  const canDelete = (user.orderCount ?? 0) === 0

  const applyStatus = async (nextStatus) => {
    setBusy(true)
    try {
      await adminApi.setUserStatus(user.id, nextStatus)
      const refreshed = await adminApi.user(user.id)
      setData(refreshed)
      setLockOpen(false)
      setUnlockOpen(false)
      toast.success(nextStatus ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await adminApi.deleteUser(user.id)
      toast.success('Đã xóa tài khoản')
      navigate('/admin/users')
    } catch (e) {
      toast.error(errorMessage(e), { duration: 5000 })
      setDeleteOpen(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <nav className="mb-2 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/admin" className="hover:text-ink hover:underline">
          Trang chủ
        </Link>
        <span className="mx-1.5">/</span>
        <Link to="/admin/users" className="hover:text-ink hover:underline">
          Quản lý khách hàng
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-slate-700">#{user.id}</span>
      </nav>

      <Link to="/admin/users" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink hover:underline">
        <ArrowLeft size={16} /> Quay lại danh sách
      </Link>

      <section className="card mb-5 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-ink text-2xl font-bold text-white">
              {avatarLetter(user.fullName)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-ink sm:text-2xl">{user.fullName}</h1>
                <StatusBadge active={user.status} />
              </div>
              <p className="mt-1 font-mono text-sm text-slate-500">Mã KH #{user.id}</p>
              <div className="mt-3 flex flex-col gap-1.5 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <Mail size={15} className="text-slate-400" /> {user.email}
                </p>
                <p className="flex items-center gap-2">
                  <Phone size={15} className="text-slate-400" /> {user.phone || 'Chưa cập nhật SĐT'}
                </p>
                <p className="text-xs text-slate-500">Đăng ký: {formatDateTime(user.createdAt)}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {user.status ? (
              <button type="button" className="btn-secondary text-red-600" onClick={() => setLockOpen(true)}>
                <Lock size={16} /> Khóa tài khoản
              </button>
            ) : (
              <button type="button" className="btn-secondary text-emerald-600" onClick={() => setUnlockOpen(true)}>
                <LockOpen size={16} /> Mở khóa tài khoản
              </button>
            )}
            <button
              type="button"
              className="btn-secondary text-red-600 disabled:opacity-40"
              disabled={!canDelete}
              title={canDelete ? 'Xóa tài khoản' : 'Không thể xóa khi đã có đơn hàng'}
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 size={16} /> Xóa
            </button>
            <Link to="/admin/users" className="btn-secondary">
              Quay lại danh sách
            </Link>
          </div>
        </div>
      </section>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShoppingBag} label="Tổng số đơn hàng" value={user.orderCount ?? 0} tone="navy" />
        <StatCard icon={Wallet} label="Tổng chi tiêu" value={formatMoney(user.totalSpent ?? 0)} tone="green" />
        <StatCard icon={CheckCircle2} label="Đơn hàng thành công" value={user.completedOrders ?? 0} tone="blue" />
        <StatCard icon={Package} label="Đơn hàng đang xử lý" value={user.processingOrders ?? 0} tone="amber" />
      </div>

      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink/10 text-ink">
              <User size={18} />
            </span>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Thông tin cá nhân</h2>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              ['Họ và tên', user.fullName],
              ['Email', user.email],
              ['Số điện thoại', user.phone || '—'],
              ['Ngày đăng ký', formatDateTime(user.createdAt) || '—'],
              ['Trạng thái', user.status ? 'Đang hoạt động' : 'Đã khóa'],
              ['Vai trò', user.role === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 px-3 py-2.5">
                <dt className="text-xs text-slate-500">{k}</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-800">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-slate-400">Mật khẩu và thông tin xác thực không được hiển thị.</p>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink/10 text-ink">
              <MapPin size={18} />
            </span>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Địa chỉ giao hàng</h2>
          </div>
          {addresses.length === 0 ? (
            <EmptyState title="Chưa có địa chỉ" description="Khách chưa cập nhật địa chỉ hồ sơ và chưa có đơn hàng." />
          ) : (
            <div className="space-y-3">
              {addresses.map((a, i) => (
                <div key={`${a.shippingAddress}-${i}`} className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-800">{a.recipientName}</p>
                    {a.fromProfile && (
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-ink-soft ring-1 ring-inset ring-blue-100">
                        Địa chỉ hồ sơ
                      </span>
                    )}
                    {a.usageCount > 0 && (
                      <span className="text-xs text-slate-500">Dùng trong {a.usageCount} đơn</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{a.phone || '—'}</p>
                  <p className="mt-1 text-sm text-slate-700">{a.shippingAddress}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {(recentCompleted.length > 0 || user.orderCount > 0) && (
        <section className="card mb-5 p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Hoạt động mua hàng</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 px-3 py-2.5">
              <p className="text-xs text-slate-500">Tần suất mua</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">
                {user.orderCount === 0
                  ? 'Chưa phát sinh đơn'
                  : user.orderCount >= 5
                    ? 'Khách mua thường xuyên'
                    : user.orderCount >= 2
                      ? 'Đã quay lại mua'
                      : 'Mới mua lần đầu'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2.5">
              <p className="text-xs text-slate-500">Tổng chi tiêu (đơn thành công)</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">{formatMoney(user.totalSpent ?? 0)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 px-3 py-2.5">
              <p className="text-xs text-slate-500">Đơn thành công gần nhất</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">
                {recentCompleted[0] ? formatDate(recentCompleted[0].orderDate) : '—'}
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <ClipboardList size={18} className="text-ink" />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Lịch sử đơn hàng</h2>
        </div>
        {orders.length === 0 ? (
          <EmptyState icon={ClipboardList} title="Chưa có đơn hàng" description="Khách hàng này chưa đặt đơn nào." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead className="border-b border-slate-200 bg-slate-50/80">
                <tr>
                  <th className="th">Mã đơn</th>
                  <th className="th">Ngày đặt</th>
                  <th className="th text-right">Số SP</th>
                  <th className="th text-right">Tổng tiền</th>
                  <th className="th">Thanh toán</th>
                  <th className="th">Trạng thái</th>
                  <th className="th text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/80">
                    <td className="td">
                      <Link to={`/admin/orders/${o.id}`} className="font-semibold text-ink-soft hover:underline">
                        {o.orderCode}
                      </Link>
                    </td>
                    <td className="td whitespace-nowrap text-slate-600">{formatDateTime(o.orderDate)}</td>
                    <td className="td text-right tabular-nums">{o.totalQuantity ?? '—'}</td>
                    <td className="td text-right font-bold tabular-nums">{formatMoney(o.totalAmount)}</td>
                    <td className="td">
                      <PaymentBadge status={o.paymentStatus} />
                    </td>
                    <td className="td">
                      <OrderStatusBadge status={o.orderStatus} awaitingPayment={customerOrderStage(o) === 'WAITING_PAYMENT'} />
                    </td>
                    <td className="td text-right">
                      <Link to={`/admin/orders/${o.id}`} className="btn-ghost btn-sm inline-flex" aria-label={`Xem đơn ${o.orderCode}`}>
                        <Eye size={16} /> Chi tiết
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <LockModal user={lockOpen ? user : null} onClose={() => setLockOpen(false)} loading={busy} onConfirm={() => applyStatus(false)} />

      <ConfirmDialog
        open={unlockOpen}
        title="Mở khóa tài khoản"
        message={`Mở khóa tài khoản "${user.fullName}" (${user.email})? Khách sẽ đăng nhập và đặt hàng được trở lại.`}
        confirmText="Mở khóa tài khoản"
        loading={busy}
        onClose={() => setUnlockOpen(false)}
        onConfirm={() => applyStatus(true)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Xóa tài khoản khách hàng"
        message={`Xóa "${user.fullName}"? Chỉ xóa được khi khách chưa từng đặt hàng.`}
        confirmText="Xóa tài khoản"
        danger
        loading={busy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
