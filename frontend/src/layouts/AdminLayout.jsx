import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Activity, Boxes, ClipboardList, ExternalLink, LayoutDashboard, LogOut, Menu, PenLine, Tags, Users, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

const NAV = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Sản phẩm', icon: Boxes },
  { to: '/admin/categories', label: 'Loại sản phẩm', icon: Tags },
  { to: '/admin/orders', label: 'Đơn hàng', icon: ClipboardList },
  { to: '/admin/users', label: 'Tài khoản', icon: Users },
  { to: '/admin/tracking', label: 'Hành vi người dùng', icon: Activity },
]

function Sidebar({ onNavigate }) {
  const linkCls = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`
  return (
    <div className="flex h-full flex-col bg-slate-900 px-3 py-4">
      <Link to="/admin" className="mb-6 flex items-center gap-2 px-2" onClick={onNavigate}>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
          <PenLine size={20} />
        </span>
        <div className="leading-tight">
          <p className="text-base font-extrabold text-white">VPP Store</p>
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Quản trị</p>
        </div>
      </Link>
      <nav className="flex flex-1 flex-col gap-1" aria-label="Menu quản trị">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkCls} onClick={onNavigate}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <Link to="/" className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-400 hover:bg-slate-800 hover:text-white" onClick={onNavigate}>
        <ExternalLink size={18} /> Về trang bán hàng
      </Link>
    </div>
  )
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    toast.success('Đã đăng xuất')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 shadow-xl">
            <Sidebar onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Mở menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          <p className="text-sm font-semibold text-slate-700">Khu vực quản trị</p>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-semibold text-slate-800">{user?.fullName}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
              {user?.fullName?.trim().charAt(0).toUpperCase()}
            </span>
            <button type="button" onClick={handleLogout} className="btn-secondary btn-sm" aria-label="Đăng xuất">
              <LogOut size={15} /> <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>
        <main className="p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
