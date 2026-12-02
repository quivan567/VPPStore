import { useState } from 'react'
import { ArrowLeft, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import { ErrorState, Field, Modal, PageHeader, Spinner } from '../../components/ui'
import { storeCategoryName } from '../../utils/constants'

export default function ClassificationsPage() {
  const categories = useAsync(() => adminApi.categories(), [])
  const options = useAsync(() => adminApi.classificationOptions(), [])
  const [selection, setSelection] = useState('')
  const [dialog, setDialog] = useState(null)
  const [name, setName] = useState('')
  const [brandIds, setBrandIds] = useState([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const category = (categories.data ?? []).find(({ id }) => String(id) === selection) ?? categories.data?.[0]
  const children = (options.data?.subcategories ?? []).filter(({ categoryId }) => categoryId === category?.id)
  const brands = options.data?.brands ?? []

  const open = (type, child) => {
    setName('')
    setBrandIds(child?.brands.map(({ id }) => id) ?? [])
    setSaveError('')
    setDialog({ type, child, category })
  }

  const save = async (event) => {
    event.preventDefault()
    if (saving) return
    if (dialog.type !== 'assign' && !name.trim()) {
      setSaveError('Vui lòng nhập tên.')
      return
    }
    setSaving(true)
    setSaveError('')
    try {
      if (dialog.type === 'child') {
        await adminApi.createSubcategory({ categoryId: dialog.category.id, name: name.trim() })
      } else if (dialog.type === 'brand') {
        await adminApi.createBrand({ name: name.trim() })
      } else {
        await adminApi.assignSubcategoryBrands(dialog.child.id, brandIds)
      }
      toast.success('Đã lưu thay đổi')
      setDialog(null)
      options.reload()
    } catch (error) {
      setSaveError(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (categories.loading || options.loading) return <Spinner label="Đang tải danh mục con và nhãn hàng…" />
  if (categories.error || options.error) {
    return <ErrorState message={categories.error || options.error} onRetry={() => { categories.reload(); options.reload() }} />
  }

  return (
    <div>
      <Link to="/admin/categories" className="mb-3 inline-flex items-center gap-2 text-sm text-ink hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Danh mục chính
      </Link>
      <PageHeader title="Danh mục con và nhãn hàng" />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(15rem,1fr)]">
        <section className="card p-4 sm:p-5" aria-labelledby="classification-subcategories">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="classification-subcategories" className="mb-3 font-semibold text-ink">Danh mục con</h2>
              <Field id="classification-parent" label="Danh mục chính">
                <select id="classification-parent" className="input min-w-40" value={category?.id ?? ''} onChange={(event) => setSelection(event.target.value)} disabled={!category}>
                  {!category && <option value="">Chưa có danh mục chính</option>}
                  {categories.data.map((parent) => (
                    <option key={parent.id} value={parent.id}>{storeCategoryName(parent.name)}{parent.status ? '' : ' (đã ẩn)'}</option>
                  ))}
                </select>
              </Field>
            </div>
            <button type="button" className="btn-primary" onClick={() => open('child')} disabled={!category}>
              <Plus size={16} aria-hidden="true" /> Thêm danh mục con
            </button>
          </div>
          {children.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Danh mục này chưa có danh mục con.</p> : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {children.map((child) => (
                <li key={child.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800">{child.name}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{child.brands.map((brand) => brand.name).join(', ') || 'Chưa gán nhãn hàng'}</p>
                  </div>
                  <button type="button" className="btn-secondary btn-sm" onClick={() => open('assign', child)} aria-label={`Gán nhãn hàng cho ${child.name}`}>
                    Gán nhãn hàng
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-4 sm:p-5" aria-labelledby="classification-brands">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="classification-brands" className="font-semibold text-ink">Nhãn hàng</h2>
            <button type="button" className="btn-secondary btn-sm" onClick={() => open('brand')}>
              <Plus size={15} aria-hidden="true" /> Thêm nhãn hàng
            </button>
          </div>
          {brands.length ? (
            <ul className="flex flex-wrap gap-2">
              {brands.map((brand) => <li key={brand.id} className="rounded-md bg-blue-50 px-2.5 py-1 text-sm text-ink">{brand.name}</li>)}
            </ul>
          ) : <p className="text-sm text-slate-600">Chưa có nhãn hàng.</p>}
        </section>
      </div>

      {dialog && (
        <Modal
          open
          onClose={() => !saving && setDialog(null)}
          title={dialog.type === 'assign' ? `Gán nhãn hàng · ${dialog.child.name}` : dialog.type === 'child' ? 'Thêm danh mục con' : 'Thêm nhãn hàng'}
          footer={<>
            <button type="button" className="btn-secondary" onClick={() => setDialog(null)} disabled={saving}>Hủy</button>
            <button type="submit" form="classification-form" className="btn-primary" disabled={saving}>
              {saving ? 'Đang lưu…' : 'Lưu'}
            </button>
          </>}
        >
          <form id="classification-form" onSubmit={save} className="space-y-3" noValidate>
            {dialog.type === 'assign' ? (
              brands.length ? (
                <fieldset className="grid gap-1 sm:grid-cols-2" disabled={saving}>
                  <legend className="sr-only">Nhãn hàng được phép chọn</legend>
                  {brands.map((brand) => (
                    <label key={brand.id} className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-slate-700 hover:bg-blue-50">
                      <input type="checkbox" className="size-4 shrink-0 accent-ink" checked={brandIds.includes(brand.id)} onChange={(event) => {
                        const checked = event.target.checked
                        setBrandIds((current) => checked ? [...current, brand.id] : current.filter((id) => id !== brand.id))
                      }} />
                      {brand.name}
                    </label>
                  ))}
                </fieldset>
              ) : <p className="text-sm text-slate-600">Hãy tạo nhãn hàng trước khi gán.</p>
            ) : (
              <>
                {dialog.type === 'child' && <p className="text-sm text-slate-600">Danh mục chính: {storeCategoryName(dialog.category.name)}</p>}
                <Field id="classification-name" label={dialog.type === 'child' ? 'Tên danh mục con' : 'Tên nhãn hàng'} required>
                  <input id="classification-name" className="input" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} disabled={saving} />
                </Field>
              </>
            )}
            {saveError && <p role="alert" className="text-sm text-red-700">{saveError}</p>}
          </form>
        </Modal>
      )}
    </div>
  )
}
