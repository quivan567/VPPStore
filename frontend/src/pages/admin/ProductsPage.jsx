import { useEffect, useState } from 'react'
import { Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import ProductImage from '../../components/ProductImage'
import { ActiveBadge, ConfirmDialog, EmptyState, ErrorState, Field, Modal, PageHeader, Pagination, Spinner, useDebounce } from '../../components/ui'
import { formatMoney } from '../../utils/format'

const EMPTY = { name: '', categoryId: '', price: '', quantity: '', imageUrl: '', description: '' }

function ProductFormModal({ open, product, categories, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const editing = !!product

  useEffect(() => {
    if (!open) return
    setErrors({})
    setForm(
      product
        ? { name: product.name, categoryId: product.categoryId, price: product.price, quantity: product.quantity, imageUrl: product.imageUrl ?? '', description: product.description ?? '' }
        : EMPTY,
    )
  }, [open, product])

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (!form.name.trim()) er.name = 'Vui lòng nhập tên sản phẩm'
    if (!form.categoryId) er.categoryId = 'Vui lòng chọn loại sản phẩm'
    if (!(Number(form.price) > 0)) er.price = 'Giá bán phải lớn hơn 0'
    if (form.quantity === '' || !Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 0) er.quantity = 'Số lượng tồn phải là số nguyên không âm'
    setErrors(er)
    if (Object.keys(er).length) return

    const payload = {
      name: form.name.trim(),
      categoryId: Number(form.categoryId),
      price: Number(form.price),
      quantity: Number(form.quantity),
      imageUrl: form.imageUrl.trim() || null,
      description: form.description.trim(),
    }
    setSaving(true)
    try {
      if (editing) await adminApi.updateProduct(product.id, payload)
      else await adminApi.createProduct(payload)
      toast.success(editing ? 'Cập nhật sản phẩm thành công' : 'Thêm sản phẩm thành công')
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
      size="lg"
      title={editing ? `Cập nhật sản phẩm #${product.id}` : 'Thêm sản phẩm mới'}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Hủy</button>
          <button type="submit" form="product-form" className="btn-primary" disabled={saving}>
            {saving && <Loader2 className="animate-spin" size={16} />} {editing ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-2">
          <Field label="Tên sản phẩm" required error={errors.name}>
            <input className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={set('name')} />
          </Field>
        </div>
        <Field label="Loại sản phẩm" required error={errors.categoryId}>
          <select className={`input ${errors.categoryId ? 'input-error' : ''}`} value={form.categoryId} onChange={set('categoryId')}>
            <option value="">-- Chọn loại --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}{c.status ? '' : ' (đã ẩn)'}</option>
            ))}
          </select>
        </Field>
        <Field label="Giá bán (đ)" required error={errors.price}>
          <input type="number" min="0" className={`input ${errors.price ? 'input-error' : ''}`} value={form.price} onChange={set('price')} />
        </Field>
        <Field label="Số lượng tồn" required error={errors.quantity}>
          <input type="number" min="0" className={`input ${errors.quantity ? 'input-error' : ''}`} value={form.quantity} onChange={set('quantity')} />
        </Field>
        <Field label="Đường dẫn hình ảnh (URL)" error={errors.imageUrl} hint="Dán link ảnh (https://...) hoặc đường dẫn nội bộ như /products/p01.svg. Để trống sẽ dùng biểu tượng mặc định theo loại">
          <div className="flex items-start gap-3">
            <input className="input" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." />
            <ProductImage
              key={form.imageUrl}
              product={{ imageUrl: form.imageUrl.trim() || null, name: form.name || 'Xem trước', categoryId: Number(form.categoryId) || 0, categoryName: categories.find((c) => c.id === Number(form.categoryId))?.name }}
              className="h-16 w-16 shrink-0 rounded-lg border border-slate-200"
              emojiSize="text-2xl"
            />
          </div>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Mô tả" error={errors.description}>
            <textarea className="input min-h-[100px]" value={form.description} onChange={set('description')} maxLength={2000} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}

function DetailModal({ product, onClose }) {
  if (!product) return null
  const row = (label, value) => (
    <div className="grid grid-cols-[130px_1fr] gap-2 py-1.5 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-slate-800">{value}</dd>
    </div>
  )
  return (
    <Modal open title={`Chi tiết sản phẩm #${product.id}`} onClose={onClose} size="lg" footer={<button type="button" className="btn-secondary" onClick={onClose}>Đóng</button>}>
      <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
        <ProductImage product={product} className="aspect-square rounded-xl" emojiSize="text-6xl" />
        <dl>
          {row('Tên sản phẩm', <strong>{product.name}</strong>)}
          {row('Loại', product.categoryName)}
          {row('Giá bán', <span className="font-bold text-red-600">{formatMoney(product.price)}</span>)}
          {row('Tồn kho', product.quantity)}
          {row('Trạng thái', <ActiveBadge active={product.status} />)}
          {row('Mô tả', <span className="whitespace-pre-line">{product.description || '—'}</span>)}
        </dl>
      </div>
    </Modal>
  )
}

export default function ProductsPage() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const q = useDebounce(search)

  const cats = useAsync(() => adminApi.categories(), [])
  const { data, loading, error, reload } = useAsync(
    () => adminApi.products({ q, categoryId: categoryId || undefined, status: status || undefined, page, size: 10 }),
    [q, categoryId, status, page],
  )

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  useEffect(() => setPage(0), [q, categoryId, status])

  const toggleStatus = async (p) => {
    try {
      await adminApi.setProductStatus(p.id, !p.status)
      toast.success(p.status ? 'Đã ẩn sản phẩm' : 'Đã hiển thị sản phẩm')
      reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const confirmDelete = async () => {
    setDeleteBusy(true)
    try {
      await adminApi.deleteProduct(deleting.id)
      toast.success('Đã xóa sản phẩm')
      setDeleting(null)
      reload()
    } catch (e) {
      toast.error(errorMessage(e), { duration: 5000 })
      setDeleting(null)
    } finally {
      setDeleteBusy(false)
    }
  }

  const items = data?.content ?? []

  return (
    <div>
      <PageHeader
        title="Quản lý sản phẩm"
        subtitle="Xem, tìm kiếm, thêm mới, cập nhật, ẩn hoặc xóa sản phẩm"
        actions={
          <button type="button" className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true) }}>
            <Plus size={17} /> Thêm sản phẩm
          </button>
        }
      />

      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_200px_160px]">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Tìm theo tên hoặc mã sản phẩm..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Lọc theo loại">
          <option value="">Tất cả loại</option>
          {(cats.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc theo trạng thái">
          <option value="">Mọi trạng thái</option>
          <option value="true">Đang bán</option>
          <option value="false">Đã ẩn</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner className="py-16" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState title="Không có sản phẩm nào" description="Thử đổi bộ lọc hoặc thêm sản phẩm mới." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">Sản phẩm</th>
                  <th className="th">Loại</th>
                  <th className="th text-right">Giá</th>
                  <th className="th text-right">Tồn kho</th>
                  <th className="th">Trạng thái</th>
                  <th className="th text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <ProductImage product={p} className="h-11 w-11 shrink-0 rounded-lg" emojiSize="text-xl" />
                        <button type="button" onClick={() => setViewing(p)} className="line-clamp-2 max-w-[260px] text-left font-medium text-slate-800 hover:text-ink hover:underline">
                          {p.name}
                        </button>
                      </div>
                    </td>
                    <td className="td">{p.categoryName}</td>
                    <td className="td text-right font-medium">{formatMoney(p.price)}</td>
                    <td className={`td text-right font-medium ${p.quantity === 0 ? 'text-red-600' : p.quantity <= 20 ? 'text-amber-600' : ''}`}>{p.quantity}</td>
                    <td className="td"><ActiveBadge active={p.status} /></td>
                    <td className="td">
                      <div className="flex justify-end gap-1">
                        <button type="button" className="btn-ghost btn-sm" onClick={() => setViewing(p)} title="Xem chi tiết" aria-label="Xem chi tiết"><Eye size={16} /></button>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => { setEditing(p); setFormOpen(true) }} title="Cập nhật" aria-label="Cập nhật"><Pencil size={16} /></button>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => toggleStatus(p)} title={p.status ? 'Ẩn sản phẩm' : 'Hiện sản phẩm'} aria-label={p.status ? 'Ẩn sản phẩm' : 'Hiện sản phẩm'}>
                          {p.status ? <EyeOff size={16} /> : <Eye size={16} className="text-emerald-600" />}
                        </button>
                        <button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => setDeleting(p)} title="Xóa" aria-label="Xóa"><Trash2 size={16} /></button>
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

      <ProductFormModal
        open={formOpen}
        product={editing}
        categories={cats.data ?? []}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); reload() }}
      />
      <DetailModal product={viewing} onClose={() => setViewing(null)} />
      <ConfirmDialog
        open={!!deleting}
        title="Xóa sản phẩm"
        message={`Bạn có chắc muốn xóa "${deleting?.name}"? Chỉ xóa được khi sản phẩm chưa nằm trong đơn hàng nào, nếu không hãy chọn "Ẩn".`}
        confirmText="Xóa"
        danger
        loading={deleteBusy}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
