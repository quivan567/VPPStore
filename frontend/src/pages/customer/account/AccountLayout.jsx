import { Link, NavLink, Outlet, useMatch, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Bell, ClipboardList, LogOut, User } from 'lucide-react'
import toast from 'react-hot-toast'
import AccountIdentity from '../../../components/AccountIdentity'
import { PageHeader } from '../../../components/ui'
import { useAuth } from '../../../context/AuthContext'
import RouteContent from '../../../routes/RouteContent'

export default function AccountLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const ordersPage = useMatch('/account/orders')
  const orderDetail = useMatch('/account/orders/:id')
  const notificationsPage = useMatch('/account/notifications')
  const [params] = useSearchParams()
  const status = params.get('status')
  const title = orderDetail ? 'Chi tiết đơn hàng'
    : ordersPage ? 'Đơn hàng của tôi'
      : notificationsPage ? 'Thông báo' : 'Tài khoản của tôi'
  const subtitle = orderDetail || notificationsPage ? undefined
    : ordersPage ? 'Theo dõi tiến độ và xem lại các đơn đã đặt'
      : 'Xem và cập nhật thông tin tài khoản của bạn'

  const link = ({ isActive }) =>
    `flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium motion-safe:transition-colors ${
      isActive ? 'bg-paper text-ink' : 'text-slate-600 hover:bg-slate-50'
    }`

  const handleLogout = async () => {
    await logout()
    toast.success('Đã đăng xuất')
    navigate('/')
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-x-6">
      <header className="lg:col-span-2 [&>div]:mb-0">
        <PageHeader
          title={title}
          subtitle={subtitle}
          actions={orderDetail && (
            <Link to={{ pathname: '/account/orders', search: status ? `?status=${encodeURIComponent(status)}` : '' }} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:underline">
              <ArrowLeft size={16} aria-hidden="true" /> Danh sách đơn hàng
            </Link>
          )}
        />
      </header>
      <aside className={`min-w-0 lg:sticky ${ordersPage ? 'lg:top-0' : 'lg:top-[var(--store-header-clearance)]'}`}>
        <div className="rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="mb-2 border-b border-slate-100 px-2 pb-2.5">
            <AccountIdentity user={user} />
          </div>
          <nav className="flex flex-wrap gap-1 lg:flex-col" aria-label="Tài khoản">
            <NavLink to="/account" end className={link}>
              <User size={17} aria-hidden="true" /> Tài khoản của tôi
            </NavLink>
            <NavLink to="/account/orders" className={link}>
              <ClipboardList size={17} /> Đơn hàng của tôi
            </NavLink>
            <NavLink to="/account/notifications" className={link}>
              <Bell size={17} aria-hidden="true" /> Thông báo
            </NavLink>
            <button type="button" onClick={handleLogout} className="flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50">
              <LogOut size={17} /> Đăng xuất
            </button>
          </nav>
        </div>
      </aside>
      <div className="min-w-0">
        <RouteContent><Outlet /></RouteContent>
      </div>
    </div>
  )
}
