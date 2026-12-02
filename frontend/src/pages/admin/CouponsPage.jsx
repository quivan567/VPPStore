import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage, fieldErrors } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import { ErrorState, Field, PageHeader, Spinner } from '../../components/ui'
import { formatDateTime, formatMoney } from '../../utils/format'

const EMPTY = { code: '', type: 'PERCENT', value: '', minOrder: '0', expiresAt: '', usageLimit: '', active: true }

export default function CouponsPage() {
  const list = useAsync(() => adminApi.coupons(), [])
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((er) => ({ ...er, [key]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      await adminApi.createCoupon({
        code: form.code.trim(),
        type: form.type,
        value: Number(form.value),
        minOrder: Number(form.minOrder || 0),
        expiresAt: form.expiresAt ? `${form.expiresAt}:00` : null,
        usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
        active: form.active,
      })
      toast.success('Đã tạo mã giảm giá')
      setForm(EMPTY)
      list.reload()
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (coupon) => {
    try {
      await adminApi.setCouponStatus(coupon.id, !coupon.active)
      list.reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const remove = async (coupon) => {
    if (!window.confirm(`Xóa mã ${coupon.code}?`)) return
    try {
      await adminApi.deleteCoupon(coupon.id)
      list.reload()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div>
      <PageHeader title="Mã giảm giá" subtitle="Khách nhập mã ở trang thanh toán. Giá trị phần trăm từ 1 đến 100, hoặc số tiền giảm cố định." />
      <form onSubmit={submit} className="card mb-6 grid gap-4 p-5 md:grid-cols-3">
        <Field label="Mã" error={errors.code}>
          <input className="input" value={form.code} onChange={set('code')} placeholder="GIAM10" maxLength={30} />
        </Field>
        <Field label="Loại">
          <select className="input" value={form.type} onChange={set('type')}>
            <option value="PERCENT">Phần trăm (%)</option>
            <option value="FIXED">Số tiền (đ)</option>
          </select>
        </Field>
        <Field label="Giá trị" error={errors.value}>
          <input className="input" type="number" min="1" value={form.value} onChange={set('value')} />
        </Field>
        <Field label="Đơn tối thiểu">
          <input className="input" type="number" min="0" value={form.minOrder} onChange={set('minOrder')} />
        </Field>
        <Field label="Hết hạn">
          <input className="input" type="datetime-local" value={form.expiresAt} onChange={set('expiresAt')} />
        </Field>
        <Field label="Số lượt (để trống = không giới hạn)">
          <input className="input" type="number" min="1" value={form.usageLimit} onChange={set('usageLimit')} />
        </Field>
        <div className="md:col-span-3">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving && <Loader2 className="animate-spin" size={16} />} Tạo mã
          </button>
        </div>
      </form>

      {list.loading && !list.data ? <Spinner /> : list.error ? <ErrorState message={list.error} onRetry={list.reload} /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Mã</th>
                <th className="th">Giảm</th>
                <th className="th">Đơn tối thiểu</th>
                <th className="th">Đã dùng</th>
                <th className="th">Hết hạn</th>
                <th className="th">Trạng thái</th>
                <th className="th" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(list.data ?? []).map((c) => (
                <tr key={c.id}>
                  <td className="td font-semibold">{c.code}</td>
                  <td className="td">{c.type === 'PERCENT' ? `${c.value}%` : formatMoney(c.value)}</td>
                  <td className="td">{formatMoney(c.minOrder)}</td>
                  <td className="td">{c.usedCount}{c.usageLimit != null ? ` / ${c.usageLimit}` : ''}</td>
                  <td className="td">{c.expiresAt ? formatDateTime(c.expiresAt) : 'Không'}</td>
                  <td className="td">{c.active ? 'Đang bật' : 'Đã tắt'}</td>
                  <td className="td text-right">
                    <button type="button" className="btn-ghost btn-sm" onClick={() => toggle(c)}>{c.active ? 'Tắt' : 'Bật'}</button>
                    <button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => remove(c)}>Xóa</button>
                  </td>
                </tr>
              ))}
              {(list.data ?? []).length === 0 && (
                <tr><td className="td py-8 text-center text-slate-400" colSpan={7}>Chưa có mã giảm giá</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
