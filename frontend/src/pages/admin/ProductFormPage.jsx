import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Loader2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import ProductImage from '../../components/ProductImage'
import { ConfirmDialog, ErrorState, Field, PageHeader, Spinner } from '../../components/ui'
import { productSku } from '../../utils/product'

const EMPTY = {
  name: '',
  categoryId: '',
  description: '',
  price: '',
  quantity: '',
  imageUrl: '',
  status: true,
}

function Section({ title, children, hint }) {
  return (
    <section className="card p-5">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  )
}

export default function ProductFormPage() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const cats = useAsync(() => adminApi.categories(), [])
  const existing = useAsync(() => (editing ? adminApi.product(id) : Promise.resolve(null)), [id, editing])

  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (!editing) {
      setForm(EMPTY)
      setDirty(false)
      return
    }
    if (!existing.data) return
    const p = existing.data
    setForm({
      name: p.name ?? '',
      categoryId: String(p.categoryId ?? ''),
      description: p.description ?? '',
      price: String(p.price ?? ''),
      quantity: String(p.quantity ?? ''),
      imageUrl: p.imageUrl ?? '',
      status: !!p.status,
    })
    setDirty(false)
  }, [editing, existing.data])

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!dirty) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const requestLeave = () => {
    if (dirty) setLeaveOpen(true)
    else navigate(editing ? `/admin/products/${id}` : '/admin/products')
  }

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((er) => ({ ...er, [key]: undefined }))
    setDirty(true)
  }

  const categoryName = useMemo(
    () => (cats.data ?? []).find((c) => String(c.id) === String(form.categoryId))?.name,
    [cats.data, form.categoryId],
  )

  const validate = () => {
    const er = {}
    if (!form.name.trim()) er.name = 'Vui lòng nhập tên sản phẩm'
    if (!form.categoryId) er.categoryId = 'Vui lòng chọn danh mục'
    if (!(Number(form.price) > 0)) er.price = 'Giá bán phải lớn hơn 0'
    if (form.quantity === '' || !Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 0) {
      er.quantity = 'Số lượng tồn phải là số nguyên không âm'
    }
    if (form.imageUrl && form.imageUrl.length > 500) er.imageUrl = 'Đường dẫn ảnh tối đa 500 ký tự'
    if (form.description && form.description.length > 2000) er.description = 'Mô tả tối đa 2000 ký tự'
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const payload = () => ({
    name: form.name.trim(),
    categoryId: Number(form.categoryId),
    price: Number(form.price),
    quantity: Number(form.quantity),
    imageUrl: form.imageUrl.trim() || null,
    description: form.description.trim() || null,
    status: form.status,
  })

  const save = async ({ continueAdd } = {}) => {
    if (!validate()) {
      toast.error('Vui lòng kiểm tra lại thông tin form')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await adminApi.updateProduct(id, payload())
        setDirty(false)
        toast.success('Cập nhật sản phẩm thành công')
        navigate(`/admin/products/${id}`)
      } else {
        const created = await adminApi.createProduct(payload())
        setDirty(false)
        toast.success('Thêm sản phẩm thành công')
        if (continueAdd) {
          setForm(EMPTY)
          setErrors({})
        } else {
          navigate(`/admin/products/${created.id}`)
        }
      }
    } catch (err) {
      setErrors((e) => ({ ...e, ...fieldErrors(err) }))
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (editing && existing.loading) return <Spinner className="py-24" label="Đang tải sản phẩm..." />
  if (editing && (existing.error || !existing.data)) {
    return <ErrorState message={existing.error ?? 'Không tìm thấy sản phẩm'} onRetry={existing.reload} />
  }

  return (
    <div>
      <nav className="mb-2 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/admin" className="hover:text-ink hover:underline">
          Trang chủ
        </Link>
        <span className="mx-1.5">/</span>
        <Link to="/admin/products" className="hover:text-ink hover:underline">
          Quản lý sản phẩm
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-slate-700">{editing ? 'Chỉnh sửa' : 'Thêm mới'}</span>
      </nav>

      <Link to={editing ? `/admin/products/${id}` : '/admin/products'} className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink hover:underline">
        <ArrowLeft size={16} /> Quay lại
      </Link>

      <PageHeader
        title={editing ? `Chỉnh sửa ${productSku(id)}` : 'Thêm sản phẩm mới'}
        subtitle={editing ? existing.data?.name : 'Điền thông tin sản phẩm văn phòng phẩm'}
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Section title="Thông tin cơ bản" hint="Các trường có dấu * là bắt buộc">
            <Field label="Tên sản phẩm" required error={errors.name}>
              <input className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={set('name')} maxLength={200} placeholder="VD: Bút bi Thiên Long TL-027 xanh" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Mã SKU" hint={editing ? 'SKU tự sinh theo mã hệ thống' : 'SKU sẽ được tạo sau khi lưu (dạng SP-12)'}>
                <input className="input bg-slate-50" value={editing ? productSku(id) : 'Tự động sau khi lưu'} disabled readOnly />
              </Field>
              <Field label="Danh mục sản phẩm" required error={errors.categoryId}>
                <select className={`input ${errors.categoryId ? 'input-error' : ''}`} value={form.categoryId} onChange={set('categoryId')}>
                  <option value="">-- Chọn danh mục --</option>
                  {(cats.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.status ? '' : ' (đã ẩn)'}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Mô tả sản phẩm" error={errors.description} hint={`${form.description.length}/2000`}>
              <textarea
                className={`input min-h-[120px] resize-y ${errors.description ? 'input-error' : ''}`}
                value={form.description}
                onChange={set('description')}
                maxLength={2000}
                placeholder="Mô tả ngắn về chất liệu, quy cách, thương hiệu..."
              />
            </Field>
          </Section>

          <Section title="Hình ảnh sản phẩm" hint="Tải file lên server (JPG, PNG, WEBP, GIF, tối đa 2MB) hoặc dán đường dẫn có sẵn.">
            <Field label="Tải ảnh lên" error={errors.file}>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="block w-full text-sm text-slate-600"
                disabled={uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  setUploading(true)
                  try {
                    const { url } = await adminApi.uploadProductImage(file)
                    setForm((f) => ({ ...f, imageUrl: url }))
                    setDirty(true)
                    toast.success('Đã tải ảnh lên')
                  } catch (err) {
                    toast.error(errorMessage(err))
                  } finally {
                    setUploading(false)
                  }
                }}
              />
              {uploading && <p className="mt-1 text-xs text-slate-500">Đang tải ảnh...</p>}
            </Field>
            <Field label="Đường dẫn hình ảnh" error={errors.imageUrl}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="relative flex-1">
                  <ImagePlus size={16} className="pointer-events-none absolute left-3 top-3 text-slate-400" />
                  <input
                    className={`input pl-9 ${errors.imageUrl ? 'input-error' : ''}`}
                    value={form.imageUrl}
                    onChange={set('imageUrl')}
                    placeholder="https://... hoặc /products/p01.svg"
                    maxLength={500}
                  />
                </div>
                {form.imageUrl && (
                  <button type="button" className="btn-secondary btn-sm shrink-0" onClick={() => { setForm((f) => ({ ...f, imageUrl: '' })); setDirty(true) }}>
                    <X size={14} /> Xóa ảnh
                  </button>
                )}
              </div>
            </Field>
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 p-4">
              <p className="mb-2 text-xs font-medium text-slate-500">Xem trước ảnh chính</p>
              <ProductImage
                key={form.imageUrl}
                product={{ imageUrl: form.imageUrl.trim() || null, name: form.name || 'Xem trước', categoryId: Number(form.categoryId) || 0, categoryName }}
                className="h-40 w-40 rounded-xl border border-slate-200 bg-white"
                emojiSize="text-5xl"
              />
            </div>
          </Section>

          <Section title="Giá & tồn kho">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Giá bán (đ)" required error={errors.price}>
                <input type="number" min="1" className={`input ${errors.price ? 'input-error' : ''}`} value={form.price} onChange={set('price')} placeholder="5000" />
              </Field>
              <Field label="Số lượng tồn kho" required error={errors.quantity}>
                <input type="number" min="0" step="1" className={`input ${errors.quantity ? 'input-error' : ''}`} value={form.quantity} onChange={set('quantity')} placeholder="100" />
              </Field>
            </div>
          </Section>

          <Section title="Trạng thái kinh doanh">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:bg-slate-50">
              <span>
                <span className="block text-sm font-medium text-slate-800">{form.status ? 'Đang kinh doanh' : 'Ngừng kinh doanh'}</span>
                <span className="text-xs text-slate-500">Sản phẩm ẩn sẽ không hiện trên trang bán hàng</span>
              </span>
              <input type="checkbox" className="h-5 w-9 cursor-pointer accent-ink" checked={form.status} onChange={set('status')} />
            </label>
          </Section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Tóm tắt</h2>
            <ProductImage
              key={`side-${form.imageUrl}-${form.categoryId}`}
              product={{ imageUrl: form.imageUrl.trim() || null, name: form.name || 'Sản phẩm', categoryId: Number(form.categoryId) || 0, categoryName }}
              className="mb-3 aspect-square w-full rounded-xl"
              emojiSize="text-6xl"
            />
            <p className="line-clamp-2 font-semibold text-slate-800">{form.name || 'Chưa đặt tên'}</p>
            <p className="mt-1 text-xs text-slate-500">{categoryName || 'Chưa chọn danh mục'}</p>
            <p className="mt-2 text-lg font-bold text-red-600">{form.price ? `${Number(form.price).toLocaleString('vi-VN')}đ` : '—'}</p>
            <p className="mt-1 text-sm text-slate-600">Tồn: {form.quantity === '' ? '—' : form.quantity}</p>
          </div>

          <div className="card flex flex-col gap-2 p-4">
            <button type="button" className="btn-primary w-full" disabled={saving} onClick={() => save()}>
              {saving && <Loader2 className="animate-spin" size={16} />}
              {editing ? 'Lưu thay đổi' : 'Lưu sản phẩm'}
            </button>
            {!editing && (
              <button type="button" className="btn-secondary w-full" disabled={saving} onClick={() => save({ continueAdd: true })}>
                Lưu và tiếp tục thêm
              </button>
            )}
            <button type="button" className="btn-ghost w-full" disabled={saving} onClick={requestLeave}>
              Hủy
            </button>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={leaveOpen}
        title="Rời trang chưa lưu?"
        message="Bạn có thay đổi chưa được lưu. Nếu rời đi, các thay đổi sẽ bị mất."
        confirmText="Rời trang"
        danger
        onClose={() => setLeaveOpen(false)}
        onConfirm={() => {
          setDirty(false)
          setLeaveOpen(false)
          navigate(editing ? `/admin/products/${id}` : '/admin/products')
        }}
      />
    </div>
  )
}
