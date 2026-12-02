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

  if (loading) return <Spinner className="min-h-[40dvh]" label="Đang kiểm tra phiên đăng nhập…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (roles && !roles.includes(user.role)) return <ForbiddenPage />
  return <Outlet />
}

/** Trang chi danh cho khach chua dang nhap (login/register): da dang nhap thi chuyen huong. */
export function GuestRoute() {
  const { user, loading } = useAuth()
  const { state } = useLocation()
  if (loading) return <Spinner className="min-h-[40dvh]" />
  if (user) {
    const from = state?.from
    const isAdmin = user.role === 'ADMIN'
    const isAdminPath = /^\/admin(?:\/|$)/i.test(from?.pathname ?? '')
    const isInternalPath = typeof from?.pathname === 'string' && /^\/(?![\/\\])/.test(from.pathname)
    const target = isInternalPath && isAdmin === isAdminPath
      ? { pathname: from.pathname, search: from.search, hash: from.hash }
      : isAdmin ? '/admin' : '/'
    return <Navigate to={target} replace />
  }
  return <Outlet />
}
