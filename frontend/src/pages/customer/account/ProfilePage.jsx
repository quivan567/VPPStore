import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { profileApi } from '../../../api'
import { errorMessage, fieldErrors } from '../../../api/client'
import { useAuth } from '../../../context/AuthContext'
import { Field, PageHeader } from '../../../components/ui'
import { EMAIL_RE, PHONE_RE } from '../../../utils/format'

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', address: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) setForm({ fullName: user.fullName ?? '', email: user.email ?? '', phone: user.phone ?? '', address: user.address ?? '' })
  }, [user])

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (saving) return
    const er = {}
    if (!form.fullName.trim()) er.fullName = 'Vui lòng nhập họ tên'
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Email không hợp lệ'
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) er.phone = 'Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)'
    setErrors(er)
    if (Object.keys(er).length) return

    setSaving(true)
    try {
      const updated = await profileApi.update({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      })
      setUser((u) => ({ ...u, ...(updated?.user ?? updated) }))
      toast.success('Cập nhật thông tin thành công')
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader title="Thông tin cá nhân" subtitle="Xem và cập nhật thông tin tài khoản của bạn" />
      <form onSubmit={submit} className="card space-y-4 p-5 sm:p-6" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ và tên" required error={errors.fullName}>
            <input className={`input ${errors.fullName ? 'input-error' : ''}`} value={form.fullName} onChange={set('fullName')} />
          </Field>
          <Field label="Email" required error={errors.email} hint="Dùng để đăng nhập, không được trùng với tài khoản khác">
            <input type="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Số điện thoại" error={errors.phone}>
            <input className={`input ${errors.phone ? 'input-error' : ''}`} inputMode="tel" value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label="Vai trò">
            <input className="input" value={user?.role === 'ADMIN' ? 'Quản trị viên' : 'Khách hàng'} disabled />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Địa chỉ">
              <input className="input" value={form.address} onChange={set('address')} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" />
            </Field>
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving && <Loader2 className="motion-safe:animate-spin" size={16} aria-hidden="true" />}
            {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>
    </div>
  )
}
