import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import AuthShell from './AuthShell'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../api/client'
import { Field } from '../../components/ui'
import { EMAIL_RE } from '../../utils/format'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: location.state?.email ?? '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  const from = location.state?.from?.pathname
  const notice = location.state?.message

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((er) => ({ ...er, [k]: undefined }))
    setServerError('')
  }

  const doLogin = async (email, password) => {
    setLoading(true)
    setServerError('')
    try {
      const user = await login(email, password)
      toast.success(`Xin chào, ${user.fullName}!`)
      // Dieu huong theo vai tro: Admin -> khu quan tri, Customer -> trang truoc do / trang chu
      if (user.role === 'ADMIN') {
        navigate(from && from.startsWith('/admin') ? from : '/admin', { replace: true })
      } else {
        navigate(from && !from.startsWith('/admin') ? from : '/', { replace: true })
      }
    } catch (e) {
      setServerError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Vui lòng nhập email hợp lệ'
    if (!form.password) er.password = 'Vui lòng nhập mật khẩu'
    setErrors(er)
    if (Object.keys(er).length) return
    doLogin(form.email.trim(), form.password)
  }

  return (
    <AuthShell
      title="Đăng nhập"
      subtitle="Chào mừng bạn quay lại VPP Store"
      footer={
        <>
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-semibold text-ink hover:underline">
            Đăng ký ngay
          </Link>
        </>
      }
    >
      {notice && <p className="mb-4 rounded-lg bg-paper px-3 py-2 text-sm text-ink">{notice}</p>}
      {location.state?.registered && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Đăng ký thành công! Hãy đăng nhập để tiếp tục.</p>
      )}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email" error={errors.email}>
          <input type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={set('email')} placeholder="email@example.com" />
        </Field>
        <Field label="Mật khẩu" error={errors.password}>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              className={`input pr-10 ${errors.password ? 'input-error' : ''}`}
              value={form.password}
              onChange={set('password')}
              placeholder="Nhập mật khẩu"
            />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-600" aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <div className="text-right">
          <Link to="/forgot-password" className="text-sm font-medium text-ink hover:underline">
            Quên mật khẩu?
          </Link>
        </div>
        {serverError && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading && <Loader2 className="animate-spin" size={17} />} Đăng nhập
        </button>
      </form>
    </AuthShell>
  )
}
