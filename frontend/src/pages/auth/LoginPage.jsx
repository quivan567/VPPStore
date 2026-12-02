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
    if (loading) return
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
      footer={
        <>
          Chưa có tài khoản?{' '}
          <Link to="/register" state={{ from: location.state?.from, email: form.email }} className="font-semibold hover:underline">
            Đăng ký tại đây
          </Link>
        </>
      }
    >
      {notice && <p className="mb-4 rounded-lg bg-paper px-3 py-2 text-sm text-ink">{notice}</p>}
      {location.state?.registered && (
        <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Đăng ký thành công! Hãy đăng nhập để tiếp tục.</p>
      )}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="login-email" label="Email" error={errors.email} required>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            className={`input min-h-11 rounded-xl ${errors.email ? 'input-error' : ''}`}
            value={form.email}
            onChange={set('email')}
            placeholder="email@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            readOnly={loading}
            required
          />
        </Field>
        <Field id="login-password" label="Mật khẩu" error={errors.password} required>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              className={`input min-h-11 rounded-xl pr-12 ${errors.password ? 'input-error' : ''}`}
              value={form.password}
              onChange={set('password')}
              placeholder="Nhập mật khẩu"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              readOnly={loading}
              required
            />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute inset-y-0 right-0 rounded-xl px-3.5 text-slate-600 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink" aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <div className="text-center">
          <Link to="/forgot-password" className="text-sm font-medium hover:underline">
            Quên mật khẩu?
          </Link>
        </div>
        {serverError && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn-primary min-h-11 w-full rounded-xl font-bold">
          {loading && <Loader2 className="motion-safe:animate-spin" size={17} aria-hidden="true" />}
          {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
      <span role="status" className="sr-only">{loading ? 'Đang đăng nhập…' : ''}</span>
    </AuthShell>
  )
}
