import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthShell from './AuthShell'
import { useAuth } from '../../context/AuthContext'
import { errorMessage, fieldErrors } from '../../api/client'
import { Field } from '../../components/ui'
import { EMAIL_RE, PHONE_RE } from '../../utils/format'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const validate = () => {
    const er = {}
    if (!form.fullName.trim()) er.fullName = 'Vui lòng nhập họ tên'
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Email không hợp lệ'
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) er.phone = 'Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)'
    if (form.password.length < 6) er.password = 'Mật khẩu tối thiểu 6 ký tự'
    if (form.confirm !== form.password) er.confirm = 'Mật khẩu xác nhận không khớp'
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      toast.success('Đăng ký tài khoản thành công!')
      navigate('/login', { replace: true, state: { registered: true, email: form.email.trim() } })
    } catch (err) {
      const fe = fieldErrors(err)
      if (Object.keys(fe).length) setErrors(fe)
      else if (err.response?.status === 409) setErrors({ email: errorMessage(err) })
      toast.error(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const f = (k, label, props = {}, hint) => (
    <Field label={label} required={k !== 'phone'} error={errors[k]} hint={hint}>
      <input className={`input ${errors[k] ? 'input-error' : ''}`} value={form[k]} onChange={set(k)} {...props} />
    </Field>
  )

  return (
    <AuthShell
      title="Tạo tài khoản"
      subtitle="Đăng ký để đặt hàng và theo dõi đơn hàng dễ dàng"
      footer={
        <>
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline">
            Đăng nhập
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {f('fullName', 'Họ và tên', { autoComplete: 'name', placeholder: 'Nguyễn Văn A' })}
        {f('email', 'Email', { type: 'email', autoComplete: 'email', placeholder: 'email@example.com' })}
        {f('phone', 'Số điện thoại', { inputMode: 'tel', autoComplete: 'tel', placeholder: '0912345678' })}
        {f('password', 'Mật khẩu', { type: 'password', autoComplete: 'new-password', placeholder: 'Tối thiểu 6 ký tự' })}
        {f('confirm', 'Xác nhận mật khẩu', { type: 'password', autoComplete: 'new-password', placeholder: 'Nhập lại mật khẩu' })}
        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading && <Loader2 className="animate-spin" size={17} />} Đăng ký
        </button>
      </form>
    </AuthShell>
  )
}
