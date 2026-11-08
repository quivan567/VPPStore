import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function ForbiddenPage() {
  const { isAdmin } = useAuth()
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-red-500">
        <ShieldAlert size={40} />
      </div>
      <h1 className="text-2xl font-bold text-slate-800">403 - Không có quyền truy cập</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        Bạn không có quyền xem trang này. Khu vực quản trị chỉ dành cho tài khoản Quản trị viên.
      </p>
      <Link to={isAdmin ? '/admin' : '/'} className="btn-primary mt-6">
        Về trang chủ
      </Link>
    </div>
  )
}
