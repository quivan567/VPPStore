import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Loader2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import ProductImage from '../../components/ProductImage'
import { ConfirmDialog, ErrorState, Field, PageHeader, Spinner } from '../../components/ui'
import { storeCategoryName } from '../../utils/constants'
import { productSku } from '../../utils/product'

const EMPTY = {
  name: '',
  categoryId: '',
  description: '',
  price: '',
  originalPrice: '',
  quantity: '',
  imageUrl: '',
  brandId: '',
  subcategoryId: '',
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
  const classifications = useAsync(() => adminApi.classificationOptions(), [])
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
      originalPrice: String(p.originalPrice ?? ''),
      quantity: String(p.quantity ?? ''),
      imageUrl: p.imageUrl ?? '',
      brandId: String(p.brandId ?? ''),
      subcategoryId: String(p.subcategoryId ?? ''),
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

  const setField = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((er) => ({ ...er, [key]: undefined }))
    setDirty(true)
  }

  const set = (key) => (e) => setField(key, e.target.type === 'checkbox' ? e.target.checked : e.target.value)

  const changeCategory = (event) => {
    const categoryId = event.target.value
    setForm((current) => ({ ...current, categoryId, subcategoryId: '', brandId: '' }))
    setErrors((current) => ({ ...current, categoryId: undefined, subcategoryId: undefined, brandId: undefined }))
    setDirty(true)
  }

  const changeSubcategory = (event) => {
    const subcategoryId = event.target.value
    setForm((current) => ({ ...current, subcategoryId, brandId: '' }))
    setErrors((current) => ({ ...current, subcategoryId: undefined, brandId: undefined }))
    setDirty(true)
  }

  const categoryName = useMemo(
    () => (cats.data ?? []).find((c) => String(c.id) === String(form.categoryId))?.name,
    [cats.data, form.categoryId],
  )

  const subcategories = (classifications.data?.subcategories ?? []).filter(({ categoryId }) => String(categoryId) === form.categoryId)
  const subcategory = subcategories.find(({ id }) => String(id) === form.subcategoryId)
  const mayKeepUnclassified = editing && !existing.data?.subcategoryId && String(existing.data?.categoryId) === form.categoryId
  const legacyBrand = mayKeepUnclassified && !form.subcategoryId && existing.data?.brandId
    ? { id: existing.data.brandId, name: existing.data.brand }
    : null
  const brands = subcategory?.brands ?? (legacyBrand ? [legacyBrand] : [])

  const validate = () => {
    const er = {}
    if (!form.name.trim()) er.name = 'Vui lòng nhập tên sản phẩm'
    if (!form.categoryId) er.categoryId = 'Vui lòng chọn danh mục'
    if (form.categoryId && !mayKeepUnclassified && !subcategory) er.subcategoryId = 'Vui lòng chọn danh mục con'
    if (form.brandId && !brands.some(({ id }) => String(id) === form.brandId)) er.brandId = 'Hãy chọn nhãn hàng phù hợp'
    if (!/^\d{1,12}$/.test(form.price) || Number(form.price) <= 0) {
      er.price = 'Giá bán phải là số nguyên dương tối đa 12 chữ số'
    }
    if (form.originalPrice !== '' && (!/^\d{1,12}$/.test(form.originalPrice) || Number(form.originalPrice) <= Number(form.price))) {
      er.originalPrice = 'Giá gốc phải là số nguyên tối đa 12 chữ số và cao hơn giá bán'
    }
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
    originalPrice: Number(form.originalPrice),
    quantity: Number(form.quantity),
    imageUrl: form.imageUrl.trim() || null,
    brandId: Number(form.brandId),
    subcategoryId: Number(form.subcategoryId),
    description: form.description.trim() || null,
    status: form.status,
  })

  const save = async ({ continueAdd } = {}) => {
    if (saving || classifications.loading) return
    if (classifications.error) {
      toast.error('Vui lòng tải lại danh mục con và nhãn hàng')
      return
    }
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
              <Field id="admin-product-category" label="Danh mục chính" required error={errors.categoryId}>
                <select id="admin-product-category" className={`input ${errors.categoryId ? 'input-error' : ''}`} value={form.categoryId} onChange={changeCategory}>
                  <option value="">-- Chọn danh mục --</option>
                  {(cats.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {storeCategoryName(c.name)}
                      {c.status ? '' : ' (đã ẩn)'}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="admin-product-subcategory" label="Danh mục con" required={!mayKeepUnclassified} error={errors.subcategoryId}>
                <select id="admin-product-subcategory" className="input" value={form.subcategoryId} onChange={changeSubcategory} disabled={!form.categoryId || classifications.loading || !!classifications.error}>
                  <option value="" disabled={!mayKeepUnclassified}>
                    {!form.categoryId ? 'Chọn danh mục chính trước' : classifications.loading ? 'Đang tải danh mục con…' : mayKeepUnclassified ? 'Chưa phân loại' : 'Chọn danh mục con'}
                  </option>
                  {subcategories.map((child) => <option key={child.id} value={child.id}>{child.name}</option>)}
                </select>
                {form.categoryId && !classifications.loading && !classifications.error && subcategories.length === 0 && (
                  <p className="mt-1 text-xs text-slate-600">Danh mục chính này chưa có danh mục con.</p>
                )}
              </Field>
              <Field id="admin-product-brand" label="Nhãn hàng" error={errors.brandId}>
                <select id="admin-product-brand" className="input" value={form.brandId} onChange={set('brandId')} disabled={brands.length === 0 || classifications.loading || !!classifications.error}>
                  <option value="">{subcategory && brands.length === 0 ? 'Danh mục con chưa có nhãn hàng' : 'Chưa gán nhãn hàng'}</option>
                  {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
                </select>
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <Link to="/admin/categories/classifications" target="_blank" rel="noopener" className="font-medium text-ink underline">Quản lý danh mục con và nhãn hàng</Link>
              <button type="button" className="font-medium text-ink underline disabled:opacity-50" disabled={classifications.loading} onClick={classifications.reload}>Tải lại danh sách chọn</button>
              {classifications.error && <p role="alert" className="text-red-700">Chưa tải được dữ liệu phân loại.</p>}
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
                    placeholder="https://... hoặc /products/p01.jpg"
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
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Giá bán (đ)" required error={errors.price}>
                <input type="number" min="1" max="999999999999" step="1" className={`input ${errors.price ? 'input-error' : ''}`} value={form.price} onChange={set('price')} placeholder="5000" />
              </Field>
              <Field label="Giá gốc (đ)" error={errors.originalPrice}>
                <input type="number" min="1" max="999999999999" step="1" className={`input ${errors.originalPrice ? 'input-error' : ''}`} value={form.originalPrice} onChange={set('originalPrice')} placeholder="Để trống nếu không giảm giá" />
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
