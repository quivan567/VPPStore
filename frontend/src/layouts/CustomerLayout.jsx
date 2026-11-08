import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ClipboardList,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  Search,
  ShoppingBag,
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

function Logo({ light = false }) {
  return (
    <Link to="/" className="group flex items-center gap-2" aria-label={`${SHOP_NAME} - Trang chủ`}>
      <span className={`font-display text-2xl font-semibold tracking-tight sm:text-[1.7rem] ${light ? 'text-white' : 'text-ink'}`}>
        {SHOP_NAME}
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
    <form onSubmit={submit} className={`relative ${className}`} role="search">
      <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm kiếm sổ tay, bút, giấy..."
        className="input w-full border-slate-200 bg-paper/70 py-2.5 pl-11 pr-4"
        aria-label="Tìm kiếm sản phẩm"
      />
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
      <Link
        to="/login"
        className="rounded-full p-2 text-ink transition hover:bg-paper"
        aria-label="Đăng nhập"
        title="Tài khoản"
      >
        <UserIcon size={20} strokeWidth={1.7} />
      </Link>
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

function Header() {
  const { cart } = useCart()
  const { user } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { data: categories } = useAsync(() => catalogApi.categories(), [])

  const navLink = ({ isActive }) =>
    `whitespace-nowrap py-3 text-sm transition ${isActive ? 'font-semibold text-ink' : 'text-slate-600 hover:text-ink'}`

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md">
      <div className="bg-ink px-4 py-2 text-center text-xs text-white/90 sm:text-sm">
        Miễn phí giao hàng cho đơn từ 300.000đ · Mở hộp kiểm tra trước khi thanh toán
      </div>

      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4">
        <div className="flex flex-1 items-center gap-2">
          <button type="button" className="rounded-full p-2 text-ink hover:bg-paper lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Mở menu">
            <Menu size={22} />
          </button>
          <Logo />
        </div>

        <SearchBox className="hidden w-full max-w-xl lg:block" />

        <div className="flex flex-1 items-center justify-end gap-1">
          <AccountMenu />
          <button
            type="button"
            onClick={() => toast('Tính năng yêu thích sẽ sớm ra mắt', { icon: '♡' })}
            className="rounded-full p-2 text-ink transition hover:bg-paper"
            aria-label="Yêu thích"
          >
            <Heart size={20} strokeWidth={1.7} />
          </button>
          <Link to="/cart" className="relative rounded-full p-2 text-ink transition hover:bg-paper" aria-label={`Giỏ hàng (${cart.totalQuantity} sản phẩm)`}>
            <ShoppingBag size={20} strokeWidth={1.7} />
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-white">
              {cart.totalQuantity > 99 ? '99+' : cart.totalQuantity}
            </span>
          </Link>
        </div>
      </div>

      <div className="px-4 pb-3 lg:hidden">
        <SearchBox />
      </div>

      <nav className="hidden border-t border-slate-100 lg:block" aria-label="Điều hướng chính">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4">
          <div className="flex items-center gap-7">
            <NavLink to="/" end className={navLink}>
              Trang chủ
            </NavLink>
            <NavLink to="/products" end className={navLink}>
              Sản phẩm
            </NavLink>
            {(categories ?? []).slice(0, 3).map((c) => (
              <Link key={c.id} to={`/products?categoryId=${c.id}`} className="whitespace-nowrap py-3 text-sm text-slate-600 transition hover:text-ink">
                {c.name}
              </Link>
            ))}
            <a href="#about" className="whitespace-nowrap py-3 text-sm text-slate-600 transition hover:text-ink">
              Về {SHOP_NAME}
            </a>
          </div>
          <a href="#store-location" className="flex items-center gap-1.5 py-3 text-sm text-slate-500 transition hover:text-ink">
            <MapPin size={15} /> Vị trí cửa hàng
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
            <div className="mt-1 flex flex-1 flex-col gap-1 overflow-y-auto text-sm">
              <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 font-medium hover:bg-paper">
                Trang chủ
              </Link>
              <Link to="/products" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 font-medium hover:bg-paper">
                Sản phẩm
              </Link>
              {(categories ?? []).map((c) => (
                <Link key={c.id} to={`/products?categoryId=${c.id}`} onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 text-slate-600 hover:bg-paper">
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
  const [email, setEmail] = useState('')

  return (
    <footer className="mt-0">
      <div className="bg-mist">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-10 sm:flex-row">
          <div>
            <h3 className="font-display text-2xl font-semibold text-ink">Nhận cảm hứng mỗi tuần</h3>
            <p className="mt-1 text-sm text-slate-600">Gợi ý sản phẩm, mẹo sắp xếp bàn học và ưu đãi sớm.</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!email.trim()) return
              toast.success('Cảm ơn bạn đã đăng ký!')
              setEmail('')
            }}
            className="flex w-full max-w-md gap-2"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email của bạn"
              className="input flex-1 rounded-md"
            />
            <button type="submit" className="btn-primary shrink-0 rounded-md px-5">
              Đăng ký
            </button>
          </form>
        </div>
      </div>

      <div className="bg-ink text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div id="store-location">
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
                <a href="#about" className="hover:text-white">
                  Câu chuyện thương hiệu
                </a>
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
          <div>
            <h3 className="mb-3 text-sm font-semibold tracking-wide text-white">Kết nối</h3>
            <p className="text-sm text-white/65">Theo dõi để nhận cảm hứng bàn học và góc làm việc mới mỗi tuần.</p>
            <div className="mt-4 rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-white/80">
              Instagram · Facebook · TikTok
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/45">
          © {new Date().getFullYear()} {SHOP_NAME}. Đồ án môn Lập trình Web Java.
        </div>
      </div>
    </footer>
  )
}

export default function CustomerLayout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className={isHome ? 'w-full flex-1' : 'mx-auto w-full max-w-7xl flex-1 px-4 py-6'}>
        <Outlet />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  )
}
