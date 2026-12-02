import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import AuthShell from './AuthShell'
import { authApi } from '../../api'
import { errorMessage } from '../../api/client'
import { Field } from '../../components/ui'
import { EMAIL_RE } from '../../utils/format'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [serverError, setServerError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!EMAIL_RE.test(email.trim())) {
      setError('Vui lòng nhập email hợp lệ')
      return
    }
    setLoading(true)
    setServerError('')
    try {
      await authApi.forgotPassword(email.trim())
      setSent(true)
    } catch (err) {
      setServerError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Quên mật khẩu"
      subtitle="Nhập email tài khoản. Nếu email tồn tại, hệ thống gửi liên kết đặt lại mật khẩu."
      footer={
        <Link to="/login" className="font-semibold text-ink hover:underline">
          Quay lại đăng nhập
        </Link>
      }
    >
      {sent ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Nếu email đã đăng ký, hãy kiểm tra hộp thư (kể cả thư rác) và mở liên kết trong 30 phút.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email" error={error}>
            <input
              type="email"
              autoComplete="email"
              className={`input ${error ? 'input-error' : ''}`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setError('')
                setServerError('')
              }}
              placeholder="email@example.com"
            />
          </Field>
          {serverError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading && <Loader2 className="animate-spin" size={17} />} Gửi liên kết
          </button>
        </form>
      )}
    </AuthShell>
  )
}
