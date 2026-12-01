import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  Search,
  ShoppingBag,
  Snowflake,
  User as UserIcon,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import NotificationBell from '../components/NotificationBell'
import WinterSnow from '../components/WinterSnow'
import { SHOP_NAME } from '../utils/constants'
import { trackEvent } from '../utils/tracking'
import ChatWidget from '../features/chatbot/ChatWidget'

function Logo({ light = false }) {
  return (
    <Link to="/" className="inline-flex shrink-0 items-center gap-2.5" aria-label={`${SHOP_NAME} - Trang chủ`}>
      <span className="grid size-9 place-items-center rounded-xl bg-[#d8f56b] text-[#172c53]">
        <BookOpen size={20} strokeWidth={2.5} aria-hidden="true" />
      </span>
      <span className={`whitespace-nowrap text-lg font-bold tracking-tight sm:text-2xl ${light ? 'text-white' : 'text-ink'}`}>
        {SHOP_NAME}
      </span>
    </Link>
  )
}

function SearchBox({ className = '' }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const termFromUrl = params.get('q') ?? ''
  const [q, setQ] = useState(termFromUrl)

  useEffect(() => setQ(termFromUrl), [termFromUrl])

  const submit = (e) => {
    e.preventDefault()
    const term = q.trim()
    trackEvent('search', { term })
    navigate(term ? `/products?q=${encodeURIComponent(term)}` : '/products')
  }

  return (
    <form onSubmit={submit} className={`relative ${className}`} role="search">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm kiếm sổ tay, bút, giấy..."
        className="input h-11 w-full rounded-xl bg-slate-50 pr-14"
        aria-label="Tìm kiếm sản phẩm"
      />
      <button type="submit" className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-lg bg-ink text-white hover:bg-ink-soft" aria-label="Tìm kiếm">
        <Search size={19} aria-hidden="true" />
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
      <div className="flex items-center gap-1">
        <Link to="/register" className="hidden rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition hover:text-ink md:inline-flex">
          Đăng ký
        </Link>
        <Link to="/login" className="btn-primary rounded-md px-3 py-2 sm:px-4" aria-label="Đăng nhập">
          <UserIcon size={17} strokeWidth={1.8} />
          <span className="hidden sm:inline">Đăng nhập</span>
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
  const item = 'flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-paper'

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="rounded-full p-2 text-ink transition hover:bg-paper"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Tài khoản"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">
          {user.fullName?.trim().charAt(0).toUpperCase() ?? 'U'}
        </span>
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-lg" role="menu">
          <div className="border-b border-slate-100 px-4 py-2.5">
            <p className="truncate text-sm font-semibold text-slate-800">{user.fullName}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-ink">{isAdmin ? 'Quản trị viên' : 'Khách hàng'}</p>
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

function Header({ showSnow, snowEnabled, onToggleSnow }) {
  const { cart } = useCart()
  const { user } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { key } = useLocation()
  const navItem = 'flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition'
  const navLink = ({ isActive }) =>
    `${navItem} ${isActive ? 'bg-[#d8f56b] text-[#172c53] hover:bg-[#e7fa9f]' : 'hover:bg-white/10'}`
  const mobileNavLink = ({ isActive }) =>
    `rounded-xl px-3 py-2.5 font-medium ${isActive ? 'bg-blue-50 text-ink' : 'hover:bg-paper'}`
  useEffect(() => setMobileOpen(false), [key])

  useEffect(() => {
    if (!mobileOpen) return
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [mobileOpen])

  return (
    <header className="sticky top-0 z-30 bg-white shadow-sm">
      <div className="relative bg-[#15264a] px-10 py-2 text-center text-xs font-medium text-white sm:text-sm">
        Kiểm tra hàng trước khi thanh toán · Hỗ trợ COD
        {showSnow && (
          <button
            type="button"
            onClick={onToggleSnow}
            aria-label="Hiệu ứng tuyết rơi"
            aria-pressed={snowEnabled}
            title={snowEnabled ? 'Tắt hiệu ứng tuyết rơi' : 'Bật hiệu ứng tuyết rơi'}
            className={`absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md hover:bg-white/15 motion-reduce:hidden ${snowEnabled ? 'text-sky-200' : 'text-slate-400'}`}
          >
            <Snowflake size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-4">
        <div className="flex flex-1 items-center gap-2">
          <button type="button" className="rounded-full p-2 text-ink hover:bg-paper lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Mở menu" aria-expanded={mobileOpen}>
            <Menu size={22} />
          </button>
          <Logo />
        </div>

        <SearchBox className="hidden w-full max-w-xl lg:block" />

        <div className="ml-auto flex shrink-0 items-center justify-end gap-2 sm:gap-3">
          <NotificationBell />
          <Link to="/cart" className="relative rounded-full p-2 text-ink transition hover:bg-paper" aria-label={`Giỏ hàng (${cart.totalQuantity} sản phẩm)`}>
            <ShoppingBag size={20} strokeWidth={1.7} />
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d8f56b] px-1 text-[11px] font-bold text-[#172c53]">
              {cart.totalQuantity > 99 ? '99+' : cart.totalQuantity}
            </span>
          </Link>
          <AccountMenu />
        </div>
      </div>

      <div className="px-4 pb-3 lg:hidden">
        <SearchBox />
      </div>

      <nav className="hidden bg-ink text-white lg:block" aria-label="Điều hướng chính">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5">
          <div className="flex items-center gap-2">
            <NavLink to="/" end className={navLink}>Trang chủ</NavLink>
            <NavLink to="/products" className={navLink}>Sản phẩm</NavLink>
          </div>
          <a href="#store-location" className={`${navItem} hover:bg-white/10`}>
            <MapPin size={16} /> Cửa hàng
          </a>
        </div>
      </nav>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[85%] flex-col bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <Logo />
              <button type="button" onClick={() => setMobileOpen(false)} className="rounded-full p-2 hover:bg-paper" aria-label="Đóng menu">
                <X size={20} />
              </button>
            </div>
            <nav className="mt-1 flex flex-1 flex-col gap-1 overflow-y-auto text-sm" aria-label="Điều hướng chính">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className={mobileNavLink}>
                Trang chủ
              </NavLink>
              <NavLink to="/products" onClick={() => setMobileOpen(false)} className={mobileNavLink}>
                Sản phẩm
              </NavLink>
              <a href="#store-location" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 font-medium hover:bg-paper">
                Cửa hàng
              </a>
            </nav>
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
    <footer className="mt-0">
      <div className="bg-ink text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
          <div id="store-location" className="scroll-mt-44">
            <Logo light />
            <p className="mt-3 text-sm leading-relaxed text-white/70">
              Không gian văn phòng phẩm tinh tế cho học tập, sáng tạo và công việc mỗi ngày.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-white/70">
              <li className="flex items-start gap-2">
                <MapPin size={16} className="mt-0.5 shrink-0" /> 1 Võ Văn Ngân, Thủ Đức, TP.HCM
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} /> 0900 000 001
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} /> support@vpp.vn
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-semibold tracking-wide text-white">Về {SHOP_NAME}</h3>
            <ul className="space-y-2 text-sm text-white/65">
              <li>
                <Link to="/#about" className="hover:text-white">
                  Câu chuyện thương hiệu
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-white">
                  Bộ sưu tập
                </Link>
              </li>
              <li>
                <Link to="/account/orders" className="hover:text-white">
                  Theo dõi đơn hàng
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-semibold tracking-wide text-white">Chăm sóc khách hàng</h3>
            <ul className="space-y-2 text-sm text-white/65">
              <li>Thanh toán khi nhận hàng (COD)</li>
              <li>Kiểm tra hàng trước khi thanh toán</li>
              <li>Đổi trả khi lỗi nhà sản xuất</li>
              <li>Hỗ trợ chọn sản phẩm qua AI</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 pb-24 text-center text-xs text-white/45 sm:pb-4">
          © {new Date().getFullYear()} {SHOP_NAME}. Đồ án môn Lập trình Web Java.
        </div>
      </div>
    </footer>
  )
}

export default function CustomerLayout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const showSnow = isHome || pathname === '/products' || pathname.startsWith('/products/')
  const [snowEnabled, setSnowEnabled] = useState(true)

  return (
    <div className="storefront flex min-h-screen flex-col">
      <Header showSnow={showSnow} snowEnabled={snowEnabled} onToggleSnow={() => setSnowEnabled((enabled) => !enabled)} />
      {showSnow && snowEnabled && <WinterSnow />}
      <main className={isHome ? 'w-full flex-1' : 'mx-auto w-full max-w-7xl flex-1 px-4 py-6'}>
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  )
}
