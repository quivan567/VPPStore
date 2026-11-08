import { useEffect, useState } from 'react'
import { Eye, Loader2, Pencil, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../components/useAsync'
import { ActiveBadge, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageHeader, Pagination, Spinner, useDebounce } from '../../components/ui'
import { formatDate, PHONE_RE } from '../../utils/format'

const roleLabel = (r) => (r === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng')

function EditModal({ user, onClose, onSaved }) {
  const [form, setForm] = useState({ fullName: '', phone: '', address: '', status: true })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) setForm({ fullName: user.fullName, phone: user.phone ?? '', address: user.address ?? '', status: user.status })
    setErrors({})
  }, [user])

  if (!user) return null

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!form.fullName.trim()) er.fullName = 'Vui lòng nhập họ tên'
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) er.phone = 'Số điện thoại không hợp lệ'
    setErrors(er)
    if (Object.keys(er).length) return
    setSaving(true)
    try {
      await adminApi.updateUser(user.id, { fullName: form.fullName.trim(), phone: form.phone.trim(), address: form.address.trim(), status: form.status })
      toast.success('Cập nhật tài khoản thành công')
      onSaved()
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Cập nhật tài khoản #${user.id}`}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Hủy</button>
          <button type="submit" form="user-form" className="btn-primary" disabled={saving}>
            {saving && <Loader2 className="animate-spin" size={16} />} Lưu thay đổi
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email (không thể đổi)">
          <input className="input" value={user.email} disabled />
        </Field>
        <Field label="Họ và tên" required error={errors.fullName}>
          <input className={`input ${errors.fullName ? 'input-error' : ''}`} value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
        </Field>
        <Field label="Số điện thoại" error={errors.phone}>
          <input className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
        </Field>
        <Field label="Địa chỉ">
          <input className="input" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.checked }))} />
          Tài khoản đang hoạt động (bỏ chọn để khóa)
        </label>
        <p className="text-xs text-slate-500">Admin không thể xem hoặc thay đổi mật khẩu của người dùng.</p>
      </form>
    </Modal>
  )
}

export default function UsersPage() {
  const { user: me } = useAuth()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(0)
  const q = useDebounce(search)
  const { data, loading, error, reload } = useAsync(() => adminApi.users({ q, role: role || undefined, page, size: 10 }), [q, role, page])

  const [viewing, setViewing] = useState(null)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  useEffect(() => setPage(0), [q, role])

  const confirmDelete = async () => {
    setDeleteBusy(true)
    try {
      await adminApi.deleteUser(deleting.id)
      toast.success('Đã xóa tài khoản')
      reload()
    } catch (e) {
      toast.error(errorMessage(e), { duration: 5000 })
    } finally {
      setDeleteBusy(false)
      setDeleting(null)
    }
  }

  const items = data?.content ?? []

  return (
    <div>
      <PageHeader title="Quản lý tài khoản" subtitle="Xem, tìm kiếm, cập nhật và xóa tài khoản người dùng" />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Tìm theo họ tên, email, số điện thoại..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Lọc theo vai trò">
          <option value="">Mọi vai trò</option>
          <option value="CUSTOMER">Khách hàng</option>
          <option value="ADMIN">Quản trị viên</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner className="py-16" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState title="Không tìm thấy tài khoản" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">Mã</th>
                  <th className="th">Họ tên</th>
                  <th className="th">Email</th>
                  <th className="th">Điện thoại</th>
                  <th className="th">Vai trò</th>
                  <th className="th text-right">Đơn hàng</th>
                  <th className="th">Trạng thái</th>
                  <th className="th text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="td text-slate-500">#{u.id}</td>
                    <td className="td font-medium text-slate-800">{u.fullName}{u.id === me?.id && <span className="ml-1 text-xs text-blue-600">(bạn)</span>}</td>
                    <td className="td">{u.email}</td>
                    <td className="td">{u.phone || '—'}</td>
                    <td className="td">{roleLabel(u.role)}</td>
                    <td className="td text-right">{u.orderCount ?? 0}</td>
                    <td className="td"><ActiveBadge active={u.status} on="Hoạt động" off="Đã khóa" /></td>
                    <td className="td">
                      <div className="flex justify-end gap-1">
                        <button type="button" className="btn-ghost btn-sm" onClick={() => setViewing(u)} title="Xem chi tiết" aria-label="Xem chi tiết"><Eye size={16} /></button>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => setEditing(u)} title="Cập nhật" aria-label="Cập nhật"><Pencil size={16} /></button>
                        <button type="button" className="btn-ghost btn-sm text-red-600 disabled:opacity-30" disabled={u.id === me?.id} onClick={() => setDeleting(u)} title="Xóa" aria-label="Xóa"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={setPage} />

      {viewing && (
        <Modal open title={`Chi tiết tài khoản #${viewing.id}`} onClose={() => setViewing(null)} footer={<button type="button" className="btn-secondary" onClick={() => setViewing(null)}>Đóng</button>}>
          <dl className="space-y-2 text-sm">
            {[
              ['Họ và tên', <strong key="n">{viewing.fullName}</strong>],
              ['Email', viewing.email],
              ['Số điện thoại', viewing.phone || '—'],
              ['Địa chỉ', viewing.address || '—'],
              ['Vai trò', roleLabel(viewing.role)],
              ['Ngày đăng ký', formatDate(viewing.createdAt)],
              ['Số đơn hàng', viewing.orderCount ?? 0],
              ['Trạng thái', <ActiveBadge key="s" active={viewing.status} on="Hoạt động" off="Đã khóa" />],
              ['Mật khẩu', <span key="p" className="text-slate-400">•••••••• (không hiển thị)</span>],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[130px_1fr] gap-2"><dt className="text-slate-500">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </Modal>
      )}

      <EditModal user={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />

      <ConfirmDialog
        open={!!deleting}
        title="Xóa tài khoản"
        message={`Bạn có chắc muốn xóa tài khoản "${deleting?.email}"? Chỉ xóa được khi người dùng chưa đặt hàng lần nào.`}
        confirmText="Xóa"
        danger
        loading={deleteBusy}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
