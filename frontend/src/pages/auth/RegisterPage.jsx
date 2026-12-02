import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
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
  const { state } = useLocation()
  const [form, setForm] = useState({ familyName: '', givenName: '', email: state?.email ?? '', phone: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: undefined, ...(k === 'familyName' ? { givenName: undefined } : {}) }))
  }

  const validate = () => {
    const er = {}
    if (!form.givenName.trim()) er.givenName = 'Vui lòng nhập tên'
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Email không hợp lệ'
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) er.phone = 'Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)'
    if (form.password.length < 6) er.password = 'Mật khẩu tối thiểu 6 ký tự'
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    if (loading || !validate()) return
    setLoading(true)
    try {
      await register({
        fullName: [form.familyName.trim(), form.givenName.trim()].filter(Boolean).join(' '),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      toast.success('Đăng ký tài khoản thành công!')
      navigate('/login', { replace: true, state: { from: state?.from, registered: true, email: form.email.trim() } })
    } catch (err) {
      const fe = fieldErrors(err)
      if (Object.keys(fe).length) setErrors({ ...fe, givenName: fe.fullName })
      else if (err.response?.status === 409) setErrors({ email: errorMessage(err) })
      toast.error(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const field = (name, label, props) => {
    const id = `register-${name}`
    const error = errors[name]
    return (
      <Field id={id} label={label} error={error} required={props.required}>
        <input
          id={id}
          name={name}
          className={`input min-h-11 rounded-xl ${error ? 'input-error' : ''}`}
          value={form[name]}
          onChange={set(name)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          readOnly={loading}
          {...props}
        />
      </Field>
    )
  }

  return (
    <AuthShell
      title="Đăng ký"
      wide
      footer={
        <>
          Đã có tài khoản?{' '}
          <Link to="/login" state={{ from: state?.from, email: form.email }} className="font-semibold hover:underline">
            Đăng nhập tại đây
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('familyName', 'Họ', { autoComplete: 'family-name', placeholder: 'Nhập họ' })}
          {field('givenName', 'Tên', { autoComplete: 'given-name', placeholder: 'Nhập tên', required: true })}
          {field('email', 'Email', { type: 'email', autoComplete: 'username', placeholder: 'email@example.com', required: true })}
          {field('phone', 'Số điện thoại', { type: 'tel', autoComplete: 'tel', placeholder: '0912345678' })}
        </div>
        {field('password', 'Mật khẩu', { type: 'password', autoComplete: 'new-password', placeholder: 'Tối thiểu 6 ký tự', required: true })}
        <button type="submit" disabled={loading} className="btn-primary min-h-11 w-full rounded-xl font-bold">
          {loading && <Loader2 className="motion-safe:animate-spin" size={17} aria-hidden="true" />}
          {loading ? 'Đang đăng ký…' : 'Đăng ký'}
        </button>
      </form>
      <span role="status" className="sr-only">{loading ? 'Đang đăng ký…' : ''}</span>
    </AuthShell>
  )
}
