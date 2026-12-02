import { useRef, useState } from 'react'
import { ImagePlus, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { profileApi } from '../../../api'
import { errorMessage, fieldErrors } from '../../../api/client'
import { useAuth } from '../../../context/AuthContext'
import { AccountAvatar } from '../../../components/AccountIdentity'
import { Field } from '../../../components/ui'
import { EMAIL_RE, PHONE_RE } from '../../../utils/format'

function profileFields(user) {
  return {
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    address: user?.address ?? '',
  }
}

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState(() => profileFields(user))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const fileInput = useRef(null)

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (saving || uploading) return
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
      const fields = profileFields(updated)
      setForm(fields)
      setUser((current) => current?.id === user.id ? { ...current, ...updated } : current)
      toast.success('Cập nhật thông tin thành công')
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || saving || uploading) return
    setAvatarError('')
    if (file.size > 1024 * 1024) {
      setAvatarError('Ảnh đại diện phải nhỏ hơn hoặc bằng 1 MB.')
      return
    }

    setUploading(true)
    try {
      const { avatarUrl } = await profileApi.uploadAvatar(file)
      setUser((current) => current?.id === user.id ? { ...current, avatarUrl } : current)
      toast.success('Đã cập nhật ảnh đại diện')
    } catch (err) {
      setAvatarError(errorMessage(err))
    } finally {
      setUploading(false)
    }
  }

  return (
    <section aria-labelledby="edit-profile" className="min-w-0 rounded-xl border border-slate-200 bg-white">
      <header className="border-b border-slate-100 px-4 py-3 sm:px-5">
        <h2 id="edit-profile" className="font-semibold text-slate-800">Sửa hồ sơ</h2>
      </header>
      <div className="grid min-w-0 xl:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="flex min-w-0 flex-col items-center gap-2 border-b border-slate-100 p-4 text-center sm:p-5 xl:col-start-2 xl:row-start-1 xl:border-b-0 xl:border-l">
          <h3 className="text-sm font-semibold text-slate-800">Ảnh đại diện</h3>
          <AccountAvatar user={user} className="size-24 text-3xl" />
          <input ref={fileInput} onChange={uploadAvatar} type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" hidden />
          <button type="button" onClick={() => fileInput.current?.click()} disabled={saving || uploading} className="btn-secondary btn-sm min-w-32" aria-describedby="avatar-formats">
            {uploading ? <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <ImagePlus size={16} aria-hidden="true" />}
            {uploading ? 'Đang tải ảnh…' : 'Chọn ảnh'}
          </button>
          <p id="avatar-formats" className="text-xs text-slate-500">JPG hoặc PNG · Tối đa 1 MB</p>
          {avatarError && <p role="alert" className="text-xs text-red-700">{avatarError}</p>}
        </div>
        <form onSubmit={submit} className="min-w-0 space-y-4 p-4 sm:p-5 xl:col-start-1 xl:row-start-1" noValidate>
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
            <button type="submit" className="btn-primary" disabled={saving || uploading}>
              {saving && <Loader2 className="motion-safe:animate-spin" size={16} aria-hidden="true" />}
              {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
