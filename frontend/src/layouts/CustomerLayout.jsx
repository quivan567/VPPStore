import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  PenLine,
  Phone,
  Search,
  ShoppingCart,
  User as UserIcon,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { catalogApi } from '../api'
import { useAsync } from '../components/useAsync'
import { SHOP_NAME } from '../utils/constants'
import { trackEvent } from '../utils/tracking'
import ChatWidget from '../features/chatbot/ChatWidget'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label={`${SHOP_NAME} - Trang chủ`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
        <PenLine size={20} />
      </span>
      <span className="whitespace-nowrap text-lg font-extrabold tracking-tight text-slate-800 sm:text-xl">
        VPP<span className="text-blue-600"> Store</span>
      </span>
    </Link>
  )
}

function SearchBox({ className = '', onDone }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')

  const submit = (e) => {
    e.preventDefault()
    const term = q.trim()
    trackEvent('search', { term })
    navigate(term ? `/products?q=${encodeURIComponent(term)}` : '/products')
    onDone?.()
  }

  return (
    <form onSubmit={submit} className={`flex ${className}`} role="search">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm bút, vở, giấy, dụng cụ văn phòng..."
        className="input rounded-r-none border-r-0"
        aria-label="Tìm kiếm sản phẩm"
      />
      <button type="submit" className="inline-flex items-center rounded-r-lg bg-blue-600 px-4 text-white hover:bg-blue-700" aria-label="Tìm kiếm">
        <Search size={18} />
      </button>
    </form>
  )
}

function AccountMenu() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  if (!user) {
    return (
      <div className="hidden items-center gap-2 sm:flex">
        <Link to="/login" className="btn-secondary btn-sm">
          Đăng nhập
        </Link>
        <Link to="/register" className="btn-primary btn-sm">
          Đăng ký
        </Link>
      </div>
    )
  }

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    toast.success('Đã đăng xuất')
    navigate('/')
  }
  const item = 'flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50'

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
          {user.fullName?.trim().charAt(0).toUpperCase() ?? 'U'}
        </span>
        <span className="hidden max-w-[120px] truncate text-sm font-medium text-slate-700 md:block">{user.fullName}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg" role="menu">
          <div className="border-b border-slate-100 px-4 py-2.5">
            <p className="truncate text-sm font-semibold text-slate-800">{user.fullName}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <p className="mt-1 text-[11px] font-medium uppercase text-blue-600">{isAdmin ? 'Quản trị viên' : 'Khách hàng'}</p>
          </div>
          {isAdmin && (
            <Link to="/admin" className={item} onClick={() => setOpen(false)} role="menuitem">
              <LayoutDashboard size={16} /> Trang quản trị
            </Link>
          )}
          <Link to="/account" className={item} onClick={() => setOpen(false)} role="menuitem">
            <UserIcon size={16} /> Thông tin cá nhân
          </Link>
          <Link to="/account/orders" className={item} onClick={() => setOpen(false)} role="menuitem">
            <ClipboardList size={16} /> Đơn hàng của tôi
          </Link>
          <button type="button" className={`${item} text-red-600`} onClick={handleLogout} role="menuitem">
            <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  )
}

function Header() {
  const { cart } = useCart()
  const { user } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { data: categories } = useAsync(() => catalogApi.categories(), [])

  const navLink = ({ isActive }) =>
    `whitespace-nowrap border-b-2 px-1 py-2.5 text-sm font-medium transition ${isActive ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600 hover:text-blue-600'}`

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        {/* Trai: menu (mobile) + logo */}
        <div className="flex flex-1 items-center gap-2">
          <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Mở menu">
            <Menu size={22} />
          </button>
          <Logo />
        </div>
        {/* Giua: o tim kiem nam chinh giua header (desktop) */}
        <SearchBox className="hidden w-full max-w-xl lg:flex" />
        {/* Phai: tai khoan + gio hang */}
        <div className="flex flex-1 items-center justify-end gap-1 sm:gap-2">
          <AccountMenu />
          <Link to="/cart" className="relative rounded-lg p-2 text-slate-700 hover:bg-slate-100" aria-label={`Giỏ hàng (${cart.totalQuantity} sản phẩm)`}>
            <ShoppingCart size={22} />
            {cart.totalQuantity > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                {cart.totalQuantity > 99 ? '99+' : cart.totalQuantity}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile/tablet: o tim kiem nam hang rieng ngay duoi header */}
      <div className="px-4 pb-3 lg:hidden">
        <SearchBox />
      </div>

      <nav className="hidden border-t border-slate-100 lg:block" aria-label="Danh mục sản phẩm">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4">
          <NavLink to="/" end className={navLink}>
            Trang chủ
          </NavLink>
          <NavLink to="/products" end className={navLink}>
            Tất cả sản phẩm
          </NavLink>
          {(categories ?? []).map((c) => (
            <Link key={c.id} to={`/products?categoryId=${c.id}`} className="whitespace-nowrap border-b-2 border-transparent px-1 py-2.5 text-sm font-medium text-slate-600 transition hover:text-blue-600">
              {c.name}
            </Link>
          ))}
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[85%] flex-col bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <Logo />
              <button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Đóng menu">
                <X size={20} />
              </button>
            </div>
            <div className="mt-1 flex flex-1 flex-col gap-1 overflow-y-auto text-sm">
              <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 font-medium hover:bg-slate-100">
                Trang chủ
              </Link>
              <Link to="/products" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 font-medium hover:bg-slate-100">
                Tất cả sản phẩm
              </Link>
              {(categories ?? []).map((c) => (
                <Link key={c.id} to={`/products?categoryId=${c.id}`} onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2.5 text-slate-600 hover:bg-slate-100">
                  {c.name}
                </Link>
              ))}
            </div>
            {!user && (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary">
                  Đăng nhập
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary">
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-slate-500">
            Văn phòng phẩm chất lượng cho học sinh, sinh viên và công sở. Mua sắm tiện lợi, thanh toán khi nhận hàng.
          </p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Mua sắm</h3>
          <ul className="space-y-2 text-sm text-slate-500">
            <li><Link to="/products" className="hover:text-blue-600">Tất cả sản phẩm</Link></li>
            <li><Link to="/cart" className="hover:text-blue-600">Giỏ hàng</Link></li>
            <li><Link to="/account/orders" className="hover:text-blue-600">Theo dõi đơn hàng</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Chính sách</h3>
          <ul className="space-y-2 text-sm text-slate-500">
            <li>Thanh toán khi nhận hàng (COD)</li>
            <li>Kiểm tra hàng trước khi thanh toán</li>
            <li>Hỗ trợ đổi trả khi lỗi do nhà sản xuất</li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Liên hệ</h3>
          <ul className="space-y-2 text-sm text-slate-500">
            <li className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0" /> 1 Võ Văn Ngân, Thủ Đức, TP.HCM</li>
            <li className="flex items-center gap-2"><Phone size={16} /> 0900 000 001</li>
            <li className="flex items-center gap-2"><Mail size={16} /> support@vpp.vn</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} {SHOP_NAME}. Đồ án môn Lập trình Web Java.
      </div>
    </footer>
  )
}

export default function CustomerLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  )
}
