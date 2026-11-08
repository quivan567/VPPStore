import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Spinner } from '../components/ui'
import ForbiddenPage from '../pages/ForbiddenPage'

/**
 * Bao ve route theo dang nhap + vai tro.
 *  - Chua dang nhap  -> /login (nho trang dang truy cap de quay lai sau khi dang nhap)
 *  - Sai vai tro     -> trang 403
 * LUU Y: kiem tra o frontend chi de dieu huong UI; backend van PHAI kiem tra quyen o moi API /api/admin/**.
 */
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner className="min-h-screen" label="Đang kiểm tra phiên đăng nhập..." />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (roles && !roles.includes(user.role)) return <ForbiddenPage />
  return <Outlet />
}

/** Trang chi danh cho khach chua dang nhap (login/register): da dang nhap thi chuyen huong. */
export function GuestRoute() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner className="min-h-screen" />
  if (user) return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/'} replace />
  return <Outlet />
}
