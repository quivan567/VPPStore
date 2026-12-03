import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Activity, Boxes, ClipboardList, ExternalLink, LayoutDashboard, LogOut, Menu, PenLine, Percent, ShieldPlus, Tags, TicketPercent, Users, X } from 'lucide-react'
import CreateAdminModal from '../components/CreateAdminModal'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import RouteContent from '../routes/RouteContent'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Quản lý sản phẩm', icon: Boxes },
  { to: '/admin/categories', label: 'Quản lý danh mục', icon: Tags },
  { to: '/admin/orders', label: 'Quản lý đơn hàng', icon: ClipboardList },
  { to: '/admin/promotions', label: 'Sự kiện khuyến mãi', icon: Percent },
  { to: '/admin/coupons', label: 'Mã giảm giá', icon: TicketPercent },
  { to: '/admin/users', label: 'Quản lý khách hàng', icon: Users },
  { to: '/admin/tracking', label: 'Báo cáo thống kê', icon: Activity },
]

function Sidebar({ onNavigate, user }) {
  const linkCls = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-white text-ink' : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`
  return (
    <div className="flex h-full flex-col bg-ink px-3 py-4">
      <Link to="/admin" className="mb-6 flex items-center gap-2 px-2" onClick={onNavigate}>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white">
          <PenLine size={20} />
        </span>
        <div className="leading-tight">
          <p className="text-base font-extrabold text-white">VPPStore</p>
          <p className="text-[11px] uppercase tracking-wider text-slate-400">Admin Panel</p>
        </div>
      </Link>
      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto" aria-label="Menu quản trị">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkCls} onClick={onNavigate}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}
      </nav>
      <Link to="/" className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-400 hover:bg-slate-800 hover:text-white" onClick={onNavigate}>
        <ExternalLink size={18} /> Về trang bán hàng
      </Link>
      {user && (
        <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-bold text-white">
            {user.fullName?.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
            <p className="truncate text-[11px] text-slate-400">Quản trị viên</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [creatingAdmin, setCreatingAdmin] = useState(false)

  const handleLogout = async () => {
    await logout()
    toast.success('Đã đăng xuất')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar user={user} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 shadow-xl">
            <Sidebar user={user} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur">
          <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Mở menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
          <p className="text-sm font-semibold text-ink">VPPStore Admin</p>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-semibold text-slate-800">{user?.fullName}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">
              {user?.fullName?.trim().charAt(0).toUpperCase()}
            </span>
            <button type="button" onClick={() => setCreatingAdmin(true)} className="btn-secondary btn-sm">
              <ShieldPlus size={15} /> <span className="hidden sm:inline">Thêm quản trị</span>
            </button>
            <button type="button" onClick={handleLogout} className="btn-secondary btn-sm" aria-label="Đăng xuất">
              <LogOut size={15} /> <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>
        <main className="p-4 sm:p-6">
          <RouteContent><Outlet /></RouteContent>
        </main>
        <CreateAdminModal open={creatingAdmin} onClose={() => setCreatingAdmin(false)} />
      </div>
    </div>
  )
}
