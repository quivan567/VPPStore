import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import AuthShell from './AuthShell'
import { authApi } from '../../api'
import { errorMessage } from '../../api/client'
import { Field } from '../../components/ui'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (password.length < 6) {
      setError('Mật khẩu tối thiểu 6 ký tự')
      return
    }
    setLoading(true)
    setServerError('')
    try {
      await authApi.resetPassword({ token, password })
      navigate('/login', { replace: true, state: { message: 'Đã đổi mật khẩu. Hãy đăng nhập lại.' } })
    } catch (err) {
      setServerError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Đặt lại mật khẩu"
      subtitle="Chọn mật khẩu mới cho tài khoản"
      footer={
        <Link to="/login" className="font-semibold text-ink hover:underline">
          Quay lại đăng nhập
        </Link>
      }
    >
      {!token ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Liên kết không hợp lệ. Hãy yêu cầu gửi lại email.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Mật khẩu mới" error={error}>
            <input
              type="password"
              autoComplete="new-password"
              className={`input ${error ? 'input-error' : ''}`}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError('')
              }}
              placeholder="Tối thiểu 6 ký tự"
            />
          </Field>
          {serverError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading && <Loader2 className="animate-spin" size={17} />} Lưu mật khẩu
          </button>
        </form>
      )}
    </AuthShell>
  )
}
