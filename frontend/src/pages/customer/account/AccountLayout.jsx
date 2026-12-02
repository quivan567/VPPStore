import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ClipboardList, LogOut, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../../context/AuthContext'

export default function AccountLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const link = ({ isActive }) =>
    `flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-paper text-ink' : 'text-slate-600 hover:bg-slate-50'
    }`

  const handleLogout = async () => {
    await logout()
    toast.success('Đã đăng xuất')
    navigate('/')
  }

  return (
    <div className="grid gap-6 md:grid-cols-[250px_1fr]">
      <aside className="md:sticky md:top-[var(--store-header-clearance)] md:self-start">
        <div className="card p-3">
          <div className="mb-2 flex items-center gap-3 border-b border-slate-100 px-2 pb-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-paper text-lg font-bold text-ink">
              {user?.fullName?.trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">{user?.fullName}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Tài khoản">
            <NavLink to="/account" end className={link}>
              <User size={17} /> Thông tin cá nhân
            </NavLink>
            <NavLink to="/account/orders" className={link}>
              <ClipboardList size={17} /> Đơn hàng của tôi
            </NavLink>
            <button type="button" onClick={handleLogout} className="flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50">
              <LogOut size={17} /> Đăng xuất
            </button>
          </nav>
        </div>
      </aside>
      <section className="min-w-0">
        <Outlet />
      </section>
    </div>
  )
}
