import { useState } from 'react'
import toast from 'react-hot-toast'
import { adminApi } from '../api'
import { errorMessage, fieldErrors } from '../api/client'
import { Field, Modal } from './ui'

const EMPTY_ADMIN = { fullName: '', email: '', phone: '', password: '' }

export default function CreateAdminModal({ open, onClose }) {
  const [form, setForm] = useState(EMPTY_ADMIN)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  if (!open) return null

  const set = (key) => (e) => {
    setForm((current) => ({ ...current, [key]: e.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const close = () => {
    if (loading) return
    setForm(EMPTY_ADMIN)
    setErrors({})
    onClose()
  }

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.fullName.trim()) next.fullName = 'Vui lòng nhập họ tên'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Email không hợp lệ'
    if (form.phone.trim() && !/^0\d{9,10}$/.test(form.phone.trim())) next.phone = 'Số điện thoại không hợp lệ'
    if (form.password.length < 6 || form.password.length > 72) next.password = 'Mật khẩu từ 6 đến 72 ký tự'
    setErrors(next)
    if (Object.keys(next).length) return

    setLoading(true)
    try {
      const created = await adminApi.createAdmin({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      toast.success(`Đã tạo quản trị ${created.email}`)
      setForm(EMPTY_ADMIN)
      setErrors({})
      onClose()
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open
      onClose={close}
      title="Thêm tài khoản quản trị"
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={close} disabled={loading}>Hủy</button>
          <button type="submit" form="create-admin-form" className="btn-primary" disabled={loading}>
            {loading ? 'Đang tạo...' : 'Tạo quản trị'}
          </button>
        </>
      }
    >
      <form id="create-admin-form" className="space-y-3" onSubmit={submit}>
        <p className="text-sm text-slate-600">
          Chỉ quản trị viên đang đăng nhập mới tạo được. Tài khoản mới dùng email và mật khẩu này để vào trang quản trị.
        </p>
        <Field label="Họ tên" required error={errors.fullName}>
          <input className="input" value={form.fullName} onChange={set('fullName')} maxLength={100} />
        </Field>
        <Field label="Email" required error={errors.email}>
          <input type="email" className="input" value={form.email} onChange={set('email')} maxLength={150} />
        </Field>
        <Field label="Số điện thoại" error={errors.phone}>
          <input className="input" value={form.phone} onChange={set('phone')} maxLength={15} placeholder="Không bắt buộc" />
        </Field>
        <Field label="Mật khẩu" required error={errors.password}>
          <input type="password" className="input" value={form.password} onChange={set('password')} maxLength={72} autoComplete="new-password" />
        </Field>
      </form>
    </Modal>
  )
}
