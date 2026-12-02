import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import { ActiveBadge, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageHeader, Spinner, useDebounce } from '../../components/ui'

function FormModal({ open, category, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', description: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const editing = !!category

  useEffect(() => {
    if (!open) return
    setErrors({})
    setForm(category ? { name: category.name, description: category.description ?? '' } : { name: '', description: '' })
  }, [open, category])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setErrors({ name: 'Vui lòng nhập tên loại sản phẩm' })
      return
    }
    setSaving(true)
    try {
      const payload = { name: form.name.trim(), description: form.description.trim() }
      if (editing) await adminApi.updateCategory(category.id, payload)
      else await adminApi.createCategory(payload)
      toast.success(editing ? 'Cập nhật loại sản phẩm thành công' : 'Thêm loại sản phẩm thành công')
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
      open={open}
      onClose={onClose}
      title={editing ? `Cập nhật loại sản phẩm #${category.id}` : 'Thêm loại sản phẩm'}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Hủy</button>
          <button type="submit" form="category-form" className="btn-primary" disabled={saving}>
            {saving && <Loader2 className="animate-spin" size={16} />} {editing ? 'Lưu thay đổi' : 'Thêm mới'}
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Tên loại sản phẩm" required error={errors.name}>
          <input className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); setErrors({}) }} />
        </Field>
        <Field label="Mô tả">
          <textarea className="input min-h-[90px]" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={500} />
        </Field>
      </form>
    </Modal>
  )
}

export default function CategoriesPage() {
  const [search, setSearch] = useState('')
  const q = useDebounce(search)
  const { data, loading, error, reload } = useAsync(() => adminApi.categories({ q }), [q])

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const toggleStatus = async (c) => {
    try {
      await adminApi.setCategoryStatus(c.id, !c.status)
      toast.success(c.status ? 'Đã ẩn loại sản phẩm' : 'Đã hiển thị loại sản phẩm')
      reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const confirmDelete = async () => {
    setDeleteBusy(true)
    try {
      await adminApi.deleteCategory(deleting.id)
      toast.success('Đã xóa loại sản phẩm')
      reload()
    } catch (e) {
      toast.error(errorMessage(e), { duration: 5000 })
    } finally {
      setDeleteBusy(false)
      setDeleting(null)
    }
  }

  const items = data ?? []

  return (
    <div>
      <PageHeader
        title="Quản lý danh mục"
        subtitle="Quản lý các danh mục chính của cửa hàng"
        actions={
          <>
            <Link to="/admin/categories/classifications" className="btn-secondary">Danh mục con &amp; nhãn hàng</Link>
            <button type="button" className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true) }}>
              <Plus size={17} /> Thêm danh mục chính
            </button>
          </>
        }
      />

      <div className="card mb-4 p-4">
        <div className="relative max-w-md">
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Tìm theo tên loại sản phẩm..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner className="py-16" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState title="Không có loại sản phẩm nào" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">Mã</th>
                  <th className="th">Tên loại</th>
                  <th className="th">Mô tả</th>
                  <th className="th text-right">Số sản phẩm</th>
                  <th className="th">Trạng thái</th>
                  <th className="th text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="td text-slate-500">#{c.id}</td>
                    <td className="td font-medium text-slate-800">{c.name}</td>
                    <td className="td max-w-[280px]"><span className="line-clamp-2">{c.description || '—'}</span></td>
                    <td className="td text-right">{c.productCount ?? 0}</td>
                    <td className="td"><ActiveBadge active={c.status} on="Hiển thị" /></td>
                    <td className="td">
                      <div className="flex justify-end gap-1">
                        <button type="button" className="btn-ghost btn-sm" onClick={() => setViewing(c)} title="Xem chi tiết" aria-label="Xem chi tiết"><Eye size={16} /></button>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => { setEditing(c); setFormOpen(true) }} title="Cập nhật" aria-label="Cập nhật"><Pencil size={16} /></button>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => toggleStatus(c)} title={c.status ? 'Ẩn loại' : 'Hiện loại'} aria-label={c.status ? 'Ẩn loại' : 'Hiện loại'}>
                          {c.status ? <EyeOff size={16} /> : <Eye size={16} className="text-emerald-600" />}
                        </button>
                        <button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => setDeleting(c)} title="Xóa" aria-label="Xóa"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FormModal open={formOpen} category={editing} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); reload() }} />

      {viewing && (
        <Modal open title={`Chi tiết loại sản phẩm #${viewing.id}`} onClose={() => setViewing(null)} footer={<button type="button" className="btn-secondary" onClick={() => setViewing(null)}>Đóng</button>}>
          <dl className="space-y-2 text-sm">
            <div className="grid grid-cols-[120px_1fr]"><dt className="text-slate-500">Tên loại</dt><dd className="font-semibold">{viewing.name}</dd></div>
            <div className="grid grid-cols-[120px_1fr]"><dt className="text-slate-500">Mô tả</dt><dd>{viewing.description || '—'}</dd></div>
            <div className="grid grid-cols-[120px_1fr]"><dt className="text-slate-500">Số sản phẩm</dt><dd>{viewing.productCount ?? 0}</dd></div>
            <div className="grid grid-cols-[120px_1fr]"><dt className="text-slate-500">Trạng thái</dt><dd><ActiveBadge active={viewing.status} on="Hiển thị" /></dd></div>
          </dl>
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Xóa loại sản phẩm"
        message={`Bạn có chắc muốn xóa danh mục "${deleting?.name}"? Danh mục cần trống cả sản phẩm và danh mục con.`}
        confirmText="Xóa"
        danger
        loading={deleteBusy}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
