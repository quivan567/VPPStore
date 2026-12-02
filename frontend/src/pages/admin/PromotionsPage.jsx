import { useEffect, useState } from 'react'
import { CalendarClock, TriangleAlert, Loader2, Plus, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import { ErrorState, Field, PageHeader, Pagination, Spinner } from '../../components/ui'
import { formatMoney } from '../../utils/format'
import { formatPromotionTime, promotionPricePreview, salePriceFromPercent } from '../../utils/promotionPricing'

const EMPTY = { name: '', startsAt: '', endsAt: '', enabled: true, discountPercent: null, items: [] }
const STATUS = {
  SCHEDULED: ['Sắp diễn ra', 'bg-blue-50 text-blue-800'],
  ACTIVE: ['Đang diễn ra', 'bg-emerald-50 text-emerald-800'],
  ENDED: ['Đã kết thúc', 'bg-slate-100 text-slate-700'],
  PAUSED: ['Tạm dừng', 'bg-amber-50 text-amber-800'],
}

function localTime(value) {
  return new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(0, 16)
}

function campaignStatus(campaign, now) {
  if (!campaign.enabled) return 'PAUSED'
  if (now < Date.parse(campaign.startsAt)) return 'SCHEDULED'
  return now < Date.parse(campaign.endsAt) ? 'ACTIVE' : 'ENDED'
}

function PricePreview({ preview }) {
  if (!preview || (!preview.overlaps.length && !preview.periods.length)) return null
  return (
    <div className="space-y-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-700">
      {preview.overlaps.length > 0 && (
        <p className="flex items-start gap-1.5 break-words text-amber-900">
          <TriangleAlert size={14} className="mt-px shrink-0" aria-hidden="true" />
          <span>Trùng lịch với {preview.overlaps.map(({ name }) => name).join(', ')}</span>
        </p>
      )}
      {preview.periods.length > 0 && (
        <div>
          <p className="mb-1 font-semibold">Giá khách sẽ thấy trong lịch đã chọn</p>
          <ul className="divide-y divide-slate-200">
            {preview.periods.map(({ start, end, price, winner }) => (
              <li key={start} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 py-1.5">
                <span>{formatPromotionTime(start)} – {formatPromotionTime(end)}</span>
                <span className="min-w-0 break-words"><strong className="text-ink">{formatMoney(price)}</strong>
                  {' · '}{winner ? winner.name ?? 'Sự kiện này' : 'Giá bán thường'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function PromotionEditor({ campaign, campaigns, onClose, onSave }) {
  const [form, setForm] = useState(() => campaign ? {
    ...campaign, startsAt: localTime(campaign.startsAt), endsAt: localTime(campaign.endsAt),
  } : EMPTY)
  const [search, setSearch] = useState({ q: '', page: 0 })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [discountInput, setDiscountInput] = useState(() => String(campaign?.discountPercent ?? ''))
  const [editingProductId, setEditingProductId] = useState(null)
  const [discountFeedback, setDiscountFeedback] = useState(null)
  const catalog = useAsync(
    (signal) => adminApi.products({ ...search, size: 5, status: true }, signal),
    [search], { debounceMs: 200 },
  )
  const items = new Set(form.items.map((item) => item.productId))
  const startsAt = Date.parse(form.startsAt + ':00+07:00')
  const endsAt = Date.parse(form.endsAt + ':00+07:00')
  const previews = form.items.map((item) => promotionPricePreview({
    item, startsAt, endsAt, enabled: form.enabled, campaignId: campaign?.id, campaigns,
  }))
  const conflicts = previews.filter((preview) => preview?.overlaps.length > 0).length
  const change = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    if (key === 'items') setDiscountFeedback(null)
  }

  function applyDiscount() {
    const value = discountInput.trim()
    const percent = Number(value)
    if (!/^\d{1,2}$/.test(value) || percent < 1 || percent > 99) {
      setDiscountFeedback({ error: 'Nhập phần trăm giảm từ 1 đến 99.' })
      return
    }

    const updated = form.items.map((item) => item.customPrice ? item : {
      ...item, salePrice: salePriceFromPercent(item.basePrice, percent) ?? '',
    })
    change('items', updated)
    change('discountPercent', percent)
    setDiscountInput(String(percent))
    const manualCount = updated.filter((item) => item.customPrice).length
    const skipped = updated.filter((item) => !item.customPrice && !item.salePrice).length
    const applied = updated.length - manualCount - skipped
    setDiscountFeedback({
      message: `Đã đặt mức giảm chung ${percent}%${applied ? ` cho ${applied} sản phẩm` : ''}.`,
      warning: skipped > 0 ? `${skipped} sản phẩm có giá bán thường quá thấp để giảm thêm.` : null,
    })
  }

  function addProduct(product) {
    change('items', [...form.items, {
      productId: product.id,
      name: product.name,
      basePrice: product.price,
      salePrice: salePriceFromPercent(product.price, form.discountPercent) ?? '',
      customPrice: false,
    }])
  }

  function setItemPrice(productId, salePrice, customPrice) {
    change('items', form.items.map((item) => item.productId === productId ? { ...item, salePrice, customPrice } : item))
  }

  async function submit(event) {
    event.preventDefault()
    if (form.endsAt <= form.startsAt) {
      setErrors({ endsAt: 'Thời gian kết thúc phải sau thời gian bắt đầu' })
      return
    }
    if (!form.items.length) {
      setErrors({ items: 'Chọn ít nhất một sản phẩm' })
      return
    }

    if (discountInput.trim() && Number(discountInput) !== form.discountPercent) {
      setDiscountFeedback({ error: 'Bấm Áp dụng để dùng mức giảm chung vừa nhập.' })
      return
    }
    const missingPrice = form.items.find((item) => !Number.isInteger(Number(item.salePrice)) || Number(item.salePrice) < 1)
    if (missingPrice) {
      setErrors({ items: `Chưa có giá sự kiện cho ${missingPrice.name}.` })
      return
    }

    setSaving(true)
    setErrors({})
    try {
      const payload = {
        name: form.name.trim(),
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        enabled: form.enabled,
        discountPercent: form.discountPercent,
        items: form.items.map(({ productId, salePrice, customPrice }) => ({ productId, salePrice: Number(salePrice), customPrice })),
      }
      const saved = campaign
        ? await adminApi.updatePromotion(campaign.id, payload)
        : await adminApi.createPromotion(payload)
      onSave(saved)
    } catch (err) {
      const fields = fieldErrors(err)
      setErrors(fields)
      if (fields.discountPercent) setDiscountFeedback({ error: fields.discountPercent })
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="card mb-6 space-y-5 p-4 sm:p-6">
      <h2 className="text-lg font-bold">{campaign ? 'Chỉnh sửa sự kiện' : 'Sự kiện mới'}</h2>
      <fieldset disabled={saving} className="space-y-5">
        <Field id="promotion-name" label="Tên sự kiện" required error={errors.name}>
          <input id="promotion-name" className="input" maxLength={150} required value={form.name}
            onChange={(e) => change('name', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="promotion-start" label="Bắt đầu" required error={errors.startsAt}>
            <input id="promotion-start" type="datetime-local" className="input" required value={form.startsAt}
              onChange={(e) => change('startsAt', e.target.value)} />
          </Field>
          <Field id="promotion-end" label="Kết thúc" required error={errors.endsAt}>
            <input id="promotion-end" type="datetime-local" className="input" required value={form.endsAt}
              onChange={(e) => change('endsAt', e.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <span>Giờ Việt Nam (UTC+7)</span>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.enabled} onChange={(e) => change('enabled', e.target.checked)} />
            Bật sự kiện theo lịch
          </label>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <section className="min-w-0 rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 font-semibold">Tìm sản phẩm</h3>
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input aria-label="Tìm sản phẩm theo tên hoặc mã" className="input !pl-9" placeholder="Tên hoặc mã sản phẩm"
                value={search.q} onChange={(e) => setSearch({ q: e.target.value, page: 0 })} />
            </div>
            <div className="mt-2 min-h-64" aria-busy={catalog.pending || catalog.loading}>
              {catalog.pending || catalog.loading ? <Spinner /> : catalog.error
                ? <ErrorState message={catalog.error} onRetry={catalog.reload} />
                : <ul className="divide-y divide-slate-100">
                  {catalog.data?.content?.map((product) => (
                    <li key={product.id} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium">{product.name}</p>
                        <p className="text-xs text-slate-600">{formatMoney(product.price)}</p>
                      </div>
                      <button type="button" className="btn-ghost btn-sm shrink-0" disabled={items.has(product.id)}
                        aria-label={items.has(product.id) ? `Đã thêm ${product.name}` : `Thêm ${product.name}`}
                        onClick={() => addProduct(product)}>
                        {items.has(product.id) ? 'Đã thêm' : 'Thêm'}
                      </button>
                    </li>
                  ))}
                  {catalog.data?.content?.length === 0 && <li className="py-4 text-sm text-slate-600">Không tìm thấy sản phẩm.</li>}
                </ul>}
            </div>
            <Pagination page={search.page} totalPages={catalog.data?.totalPages ?? 0}
              onChange={(page) => setSearch((current) => ({ ...current, page }))} />
          </section>
          <section className="min-w-0 rounded-xl border border-slate-200 p-4">
            <h3 className="mb-2 font-semibold">Sản phẩm áp dụng ({form.items.length})</h3>
            {errors.items && <p role="alert" className="mb-2 text-sm text-red-700">{errors.items}</p>}
            {form.items.length === 0 && <p className="text-sm text-slate-600">Chọn sản phẩm để áp dụng mức giảm chung hoặc chỉnh giá riêng.</p>}
            {form.items.length > 0 && (
              <div className="mb-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <label htmlFor="promotion-discount-percent" className="mb-1.5 block text-sm font-medium text-slate-800">
                  Mức giảm chung (%)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input id="promotion-discount-percent" className="input max-w-24" inputMode="numeric"
                    placeholder="VD 15" value={discountInput}
                    aria-invalid={!!discountFeedback?.error}
                    aria-describedby={discountFeedback?.error ? 'promotion-discount-error' : 'promotion-discount-hint'}
                    onChange={(e) => {
                      setDiscountInput(e.target.value)
                      setDiscountFeedback(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        applyDiscount()
                      }
                    }} />
                  <button type="button" className="btn-secondary" disabled={!discountInput.trim()}
                    onClick={applyDiscount}>
                    Áp dụng
                  </button>
                </div>
                <p id="promotion-discount-hint" className="mt-1.5 text-xs text-slate-600">
                  Giảm theo giá bán thường. Sản phẩm có giá riêng giữ mức giá đã đặt.
                </p>
                {discountFeedback?.error && <p id="promotion-discount-error" role="alert" className="mt-1.5 text-xs text-red-700">{discountFeedback.error}</p>}
                {discountFeedback?.message && <p role="status" className="mt-1.5 text-xs text-emerald-800">{discountFeedback.message}</p>}
                {discountFeedback?.warning && <p role="status" className="mt-1.5 text-xs text-amber-900">{discountFeedback.warning}</p>}
              </div>
            )}
            <ul className="divide-y divide-slate-100">
              {form.items.map((item, index) => {
                const editing = editingProductId === item.productId
                const commonPrice = salePriceFromPercent(item.basePrice, form.discountPercent)
                return (
                  <li key={item.productId} className="space-y-2 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-slate-600">Giá bán thường {formatMoney(item.basePrice)}</p>
                      </div>
                      <button type="button" className="btn-ghost btn-sm shrink-0 text-red-700"
                        aria-label={`Bỏ ${item.name}`}
                        onClick={() => {
                          if (editing) setEditingProductId(null)
                          change('items', form.items.filter((other) => other.productId !== item.productId))
                        }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {item.salePrice ? (
                        <span className="text-sm font-semibold text-ink">{formatMoney(item.salePrice)}</span>
                      ) : (
                        <span className="text-xs text-slate-600">Chưa có giá sự kiện</span>
                      )}
                      {item.salePrice && <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
                        {item.customPrice ? 'Giá riêng' : `Giảm chung ${form.discountPercent}%`}
                      </span>}
                      {!editing && <button type="button" className="btn-ghost btn-sm"
                        aria-label={`Chỉnh giá riêng cho ${item.name}`}
                        onClick={() => setEditingProductId(item.productId)}>Chỉnh riêng</button>}
                      {item.customPrice && commonPrice != null && (
                        <button type="button" className="btn-ghost btn-sm"
                          aria-label={`Dùng mức giảm chung cho ${item.name}`}
                          onClick={() => {
                            setItemPrice(item.productId, commonPrice, false)
                            setEditingProductId(null)
                          }}>Dùng mức giảm chung</button>
                      )}
                    </div>
                    {editing && (
                      <div className="flex flex-wrap items-end gap-2">
                        <label className="space-y-1 text-xs font-medium text-slate-700">
                          <span>Giá riêng (đ)</span>
                          <input autoFocus required type="number" min={1} max={999999999999} step={1} className="input"
                            aria-label={`Giá riêng của ${item.name}`} value={item.salePrice}
                            onChange={(e) => setItemPrice(item.productId, e.target.value, true)} />
                        </label>
                        <button type="button" className="btn-outline btn-sm"
                          onClick={() => setEditingProductId(null)}>Xong</button>
                      </div>
                    )}
                    <PricePreview preview={previews[index]} />
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </fieldset>
      {startsAt < endsAt && form.items.length > 0 && (
        <p aria-live="polite" className="text-sm text-slate-700">
          {form.items.length} sản phẩm · {formatPromotionTime(startsAt)} – {formatPromotionTime(endsAt)}
          {conflicts > 0 && <span className="ml-2 font-medium text-amber-900">· {conflicts} sản phẩm trùng lịch</span>}
          {!form.enabled && <span className="ml-2 font-medium text-amber-900">· Sự kiện đang tắt</span>}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn-outline" disabled={saving} onClick={onClose}>Đóng</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving && <Loader2 size={16} className="animate-spin" />} Lưu sự kiện
        </button>
      </div>
    </form>
  )
}

export default function PromotionsPage() {
  const list = useAsync(() => adminApi.promotions(), [])
  const [editor, setEditor] = useState(null)
  const [changing, setChanging] = useState(null)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10000)
    return () => window.clearInterval(timer)
  }, [])

  function upsert(saved) {
    setNow(Date.now())
    list.setData((current) => (current ?? []).some((item) => item.id === saved.id)
      ? current.map((item) => item.id === saved.id ? saved : item)
      : [saved, ...(current ?? [])])
    list.reload({ quiet: true })
  }

  async function toggle(campaign) {
    setChanging(campaign.id)
    try {
      upsert(await adminApi.setPromotionStatus(campaign.id, !campaign.enabled))
      toast.success(campaign.enabled ? 'Đã tạm dừng sự kiện' : 'Đã bật sự kiện theo lịch')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setChanging(null)
    }
  }

  return (
    <div>
      <PageHeader title="Sự kiện khuyến mãi" subtitle="Đặt lịch giảm giá cho từng sản phẩm."
        actions={<button type="button" className="btn-primary" disabled={!!editor || list.loading || !!list.error || changing !== null}
          onClick={() => setEditor('new')}><Plus size={18} /> Tạo sự kiện</button>} />
      {editor && <PromotionEditor key={editor.id ?? 'new'} campaign={editor === 'new' ? null : editor} campaigns={list.data ?? []}
        onClose={() => setEditor(null)}
        onSave={(saved) => { upsert(saved); setEditor(null); toast.success('Đã lưu sự kiện khuyến mãi') }} />}
      {list.loading && !list.data ? <Spinner /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} />
        : <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead className="bg-slate-50">
              <tr><th className="th">Sự kiện</th><th className="th">Lịch áp dụng</th><th className="th">Sản phẩm</th>
                <th className="th">Trạng thái</th><th className="th"><span className="sr-only">Thao tác</span></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(list.data ?? []).map((campaign) => {
                const status = campaignStatus(campaign, now)
                const [label, style] = STATUS[status]
                return <tr key={campaign.id}>
                  <td className="td max-w-60 break-words font-semibold">{campaign.name}</td>
                  <td className="td whitespace-nowrap">
                    <div className="flex items-center gap-2"><CalendarClock size={16} /> {formatPromotionTime(campaign.startsAt)}</div>
                    <div className="pl-6 text-slate-600">đến {formatPromotionTime(campaign.endsAt)}</div>
                  </td>
                  <td className="td">{campaign.items.length}</td>
                  <td className="td"><span className={`whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${style}`}>{label}</span></td>
                  <td className="td whitespace-nowrap text-right">
                    <button type="button" className="btn-ghost btn-sm" disabled={!!editor || changing !== null}
                      onClick={() => { setEditor(campaign); window.scrollTo({ top: 0 }) }}>Chỉnh sửa</button>
                    {status !== 'ENDED' && <button type="button" className="btn-ghost btn-sm" disabled={!!editor || changing !== null}
                      onClick={() => toggle(campaign)}>{changing === campaign.id && <Loader2 size={14} className="animate-spin" />}
                      {campaign.enabled ? 'Tạm dừng' : 'Bật'}</button>}
                  </td>
                </tr>
              })}
              {(list.data ?? []).length === 0 && <tr><td className="td py-8 text-center text-slate-600" colSpan={5}>
                Chưa có sự kiện khuyến mãi
              </td></tr>}
            </tbody>
          </table>
        </div>}
    </div>
  )
}
