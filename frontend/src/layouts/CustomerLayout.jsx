import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  BadgeCheck,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Search,
  Snowflake,
  Sparkles,
  Truck,
  User as UserIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { catalogApi } from '../api'
import CartPreview from '../components/CartPreview'
import NotificationBell from '../components/NotificationBell'
import { useAsync } from '../components/useAsync'
import { useAuth } from '../context/AuthContext'
import WinterSnow from '../components/WinterSnow'
import { PROMOTION_PATH, PROMOTION_TITLE, SHOP_NAME, storeCategoryName } from '../utils/constants'
import { trackEvent } from '../utils/tracking'
import ChatWidget from '../features/chatbot/ChatWidget'
import RouteContent from '../routes/RouteContent'

const SUPPORT_PHONE = '0900 000 001'
const SUPPORT_LINK = 'tel:0900000001'
const headerAction = 'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-ink transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:px-3'

function Logo({ light = false }) {
  return (
    <Link to="/" className="inline-flex shrink-0 items-center gap-1.5 min-[360px]:gap-2.5" aria-label={`${SHOP_NAME} - Trang chủ`}>
      <span className="grid size-8 place-items-center rounded-xl bg-[#d8f56b] text-[#172c53] min-[360px]:size-9">
        <BookOpen size={20} strokeWidth={2.5} aria-hidden="true" />
      </span>
      <span className={`whitespace-nowrap font-bold tracking-tight min-[360px]:text-lg sm:text-2xl ${light ? 'text-white' : 'text-ink'}`}>
        {SHOP_NAME}
      </span>
    </Link>
  )
}

function SearchBox({ className = '', compact = false }) {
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
        placeholder={compact ? 'Tìm kiếm…' : 'Tìm kiếm sổ tay, bút, giấy...'}
        className={`input placeholder:text-slate-500 focus:border-ink/40 focus:bg-white motion-safe:transition-colors motion-safe:duration-200 ${compact ? 'h-10 rounded-full bg-white pr-10 pl-2.5 sm:pl-3' : 'h-11 rounded-xl bg-slate-50 pr-14'}`}
        aria-label="Tìm kiếm sản phẩm"
      />
      <button type="submit" className={`absolute inset-y-1 right-1 grid place-items-center ${compact ? 'store-toolbar-action w-8 bg-blue-50' : 'w-10 rounded-lg bg-ink text-white hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink motion-safe:transition-colors'}`} aria-label="Tìm kiếm">
        <Search size={compact ? 16 : 19} aria-hidden="true" />
      </button>
    </form>
  )
}

function AccountMenu() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const { key } = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const trigger = useRef(null)

  useEffect(() => setOpen(false), [key])

  useEffect(() => {
    if (!open) return
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  if (!user) {
    return (
      <NavLink to="/login" className={headerAction} aria-label="Đăng nhập / Đăng ký">
        <UserIcon size={21} className="shrink-0" aria-hidden="true" />
        <span className="hidden flex-col whitespace-nowrap leading-tight md:flex">
          <span>Đăng nhập / Đăng ký</span>
          <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-slate-600">
            Tài khoản của tôi
            <ChevronRight size={13} aria-hidden="true" />
          </span>
        </span>
      </NavLink>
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
    <div className="relative" ref={ref} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }} onKeyDown={(event) => {
      if (event.key === 'Escape' && open) {
        setOpen(false)
        trigger.current?.focus()
      }
    }}>
      <button
        type="button"
        ref={trigger}
        onClick={() => setOpen((o) => !o)}
        className={headerAction}
        aria-expanded={open}
        aria-controls="store-account-links"
      >
        <UserIcon size={22} aria-hidden="true" />
        <span className="sr-only md:not-sr-only md:whitespace-nowrap">Tài khoản</span>
        <ChevronDown size={13} className="hidden md:block" aria-hidden="true" />
      </button>
      <div id="store-account-links" hidden={!open} className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
        <div className="border-b border-slate-100 px-4 py-2.5">
          <p className="truncate text-sm font-semibold text-slate-800">{user.fullName}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-ink">{isAdmin ? 'Quản trị viên' : 'Khách hàng'}</p>
        </div>
        {isAdmin && (
          <Link to="/admin" className={item} onClick={() => setOpen(false)}>
            <LayoutDashboard size={16} /> Trang quản trị
          </Link>
        )}
        <Link to="/account" className={item} onClick={() => setOpen(false)}>
          <UserIcon size={16} /> Thông tin cá nhân
        </Link>
        <Link to="/account/orders" className={item} onClick={() => setOpen(false)}>
          <ClipboardList size={16} /> Đơn hàng của tôi
        </Link>
        <button type="button" className={`${item} text-red-600`} onClick={handleLogout}>
          <LogOut size={16} /> Đăng xuất
        </button>
      </div>
    </div>
  )
}

const ANNOUNCEMENT_INTERVAL_MS = 10_000
const announcementMessage = 'inline-flex min-h-5 items-center justify-center gap-1.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

function StoreAnnouncements() {
  const [active, setActive] = useState(0)
  const [keyboardFocused, setKeyboardFocused] = useState(false)

  useEffect(() => {
    if (keyboardFocused) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((current) => (current + 1) % 3)
    }, ANNOUNCEMENT_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [keyboardFocused])

  return (
    <div
      className="grid"
      role="region"
      aria-label="Thông tin từ VPP Store"
      onFocusCapture={(event) => setKeyboardFocused(event.target.matches(':focus-visible'))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocused(false)
      }}
    >
      <div className="store-announcement-slide" data-active={active === 0}>
        <span className={announcementMessage}>
          <Truck size={14} className="shrink-0 text-sky-200" aria-hidden="true" />
          <span>Kiểm tra hàng trước khi thanh toán · Hỗ trợ COD</span>
        </span>
      </div>
      <div className="store-announcement-slide" data-active={active === 1}>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('chat:open'))}
          className={`${announcementMessage} hover:underline`}
        >
          <Sparkles size={14} className="store-announcement-sparkle shrink-0 text-sky-200" aria-hidden="true" />
          <span>Tìm văn phòng phẩm theo ngân sách cùng Trợ lý AI</span>
        </button>
      </div>
      <div className="store-announcement-slide" data-active={active === 2}>
        <Link to={PROMOTION_PATH} className={`${announcementMessage} hover:underline`}>
          <picture className="shrink-0">
            <source media="(prefers-reduced-motion: reduce)" srcSet="/images/promotion-flame.png" />
            <img src="/images/promotion-flame.gif" alt="" width={15} height={17} className="block h-4 w-auto" />
          </picture>
          <span>Khám phá sản phẩm đang giảm giá</span>
        </Link>
      </div>
    </div>
  )
}

function Header({ showSnow, snowEnabled, onToggleSnow, sticky }) {
  const { pathname, key } = useLocation()
  const [params] = useSearchParams()
  const compactBoundaryRef = useRef(null)
  const [pastHeader, setPastHeader] = useState(false)
  const compact = sticky && pastHeader
  const [openCategory, setOpenCategory] = useState(null)
  const navigationRef = useRef(null)
  const categoryTrigger = useRef(null)
  const firstTypeLink = useRef(null)
  const { data: categories } = useAsync(() => catalogApi.categories(), [])
  const { data: classifications } = useAsync(() => catalogApi.classifications(), [])
  const activeCategory = pathname === '/products' ? params.get('categoryId') : null
  const activeType = activeCategory ? params.get('productType') : null
  const promotionActive = pathname === '/products' && params.get('onSale') === 'true'
  const shortcuts = [
    { to: '/products', label: 'Tất cả sản phẩm', active: pathname === '/products' && !activeCategory && !promotionActive },
    ...(categories ?? []).map(({ id, name }) => ({
      to: `/products?categoryId=${id}`,
      label: storeCategoryName(name),
      active: activeCategory === String(id),
      types: [...new Set((classifications ?? []).filter((item) => item.categoryId === id && item.productType).map((item) => item.productType))]
        .sort((a, b) => a.localeCompare(b, 'vi')),
    })),
  ]

  useEffect(() => setOpenCategory(null), [key, compact])

  useEffect(() => {
    if (!openCategory) return
    if (openCategory.keyboard) firstTypeLink.current?.focus({ preventScroll: true })
    const closeOutside = (event) => {
      if (!navigationRef.current?.contains(event.target)) setOpenCategory(null)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [openCategory])

  useEffect(() => {
    if (!sticky) {
      setPastHeader(false)
      return undefined
    }
    const boundary = compactBoundaryRef.current
    const updateCompact = () => setPastHeader(boundary.getBoundingClientRect().top <= 0)

    updateCompact()
    window.addEventListener('scroll', updateCompact, { passive: true })
    window.addEventListener('resize', updateCompact)
    return () => {
      window.removeEventListener('scroll', updateCompact)
      window.removeEventListener('resize', updateCompact)
    }
  }, [sticky])

  function showCategoryTypes(shortcut, item, keyboard = false) {
    categoryTrigger.current = item.querySelector('button')
    const left = item.getBoundingClientRect().left - navigationRef.current.getBoundingClientRect().left
    setOpenCategory({ ...shortcut, left, keyboard })
  }

  return (
    <>
      <div className="store-announcement relative px-10 py-1.5 text-center text-xs font-medium leading-5 text-white">
        {sticky && <span ref={compactBoundaryRef} className="pointer-events-none absolute top-[calc(100%+var(--store-header-upper-height))] left-0" aria-hidden="true" />}
        <StoreAnnouncements />
        {showSnow && (
          <button
            type="button"
            onClick={onToggleSnow}
            aria-label="Hiệu ứng tuyết rơi"
            aria-pressed={snowEnabled}
            title={snowEnabled ? 'Tắt hiệu ứng tuyết rơi' : 'Bật hiệu ứng tuyết rơi'}
            className={`absolute inset-y-0 right-2 grid w-8 place-items-center rounded-md hover:bg-white/15 motion-reduce:hidden ${snowEnabled ? 'text-sky-200' : 'text-slate-300'}`}
          >
            <Snowflake size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      <header className={`store-header pointer-events-none z-30 ${sticky ? 'sticky' : ''}`} data-compact={compact}>
        <div className="store-header-surface pointer-events-auto relative bg-white shadow-sm">
          <div className="store-header-nav-surface absolute inset-x-0 bottom-0 h-[var(--store-header-nav-height)] border-y border-slate-200/80" aria-hidden="true" />
          <div className="store-header-grid relative mx-auto grid max-w-7xl items-center gap-x-2 px-4 md:gap-x-3">
            <div className="store-header-brand min-w-0"><Logo /></div>
            <SearchBox className="store-header-search min-w-0" compact={compact} />
            <div className="store-header-utilities flex items-center justify-self-end">
              <a href="#store-location" className={headerAction} aria-label="Vị trí cửa hàng">
                <MapPin size={19} aria-hidden="true" />
                <span className="hidden whitespace-nowrap lg:inline">Cửa hàng</span>
              </a>
              <div className="md:border-l md:border-slate-200 md:pl-1">
                <AccountMenu />
              </div>
            </div>
            <div className={`store-header-cart flex items-center gap-1 ${compact ? '' : 'md:border-l md:border-slate-200 md:pl-1'}`}>
              <CartPreview compact={compact} />
              <NotificationBell compact={compact} />
            </div>
            <ul aria-label="Thông tin mua hàng" className="store-header-benefits hidden items-center gap-x-4 self-start whitespace-nowrap pl-0.5 text-sm font-medium leading-5 text-slate-700 md:flex">
              <li className="inline-flex items-center gap-1.5">
                <BadgeCheck size={16} className="shrink-0 text-ink" aria-hidden="true" />
                Sản phẩm chính hãng
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Truck size={16} className="shrink-0 text-ink" aria-hidden="true" />
                Giao hàng tận nơi
              </li>
            </ul>

            <nav ref={navigationRef} className="store-header-navigation relative flex min-w-0 items-center gap-2 self-stretch text-ink lg:gap-3" aria-label="Điều hướng cửa hàng" onPointerLeave={(event) => {
              if (event.pointerType === 'mouse' && !openCategory?.keyboard && !document.activeElement?.closest('#store-category-types')) {
                setOpenCategory(null)
              }
            }} onKeyDown={(event) => {
              if (event.key === 'Escape' && openCategory) {
                setOpenCategory(null)
                categoryTrigger.current?.focus()
              }
            }}>
              <ul className="flex h-full min-w-0 items-center gap-1 overflow-x-auto py-1 [scrollbar-width:thin] lg:gap-2" onScroll={() => setOpenCategory(null)}>
                {shortcuts.map(({ to, label, active, types }) => (
                  <li
                    key={to}
                    className="store-nav-item flex shrink-0 items-center rounded-lg motion-safe:transition-colors"
                    data-highlighted={active || openCategory?.to === to}
                    onPointerEnter={(event) => {
                      if (event.pointerType !== 'mouse') return
                      if (types?.length) {
                        showCategoryTypes({ to, label, types }, event.currentTarget)
                      } else {
                        setOpenCategory(null)
                      }
                    }}
                  >
                    <Link
                      to={to}
                      aria-current={active && !activeType ? 'page' : undefined}
                      className={`store-nav-control inline-flex min-h-9 items-center whitespace-nowrap pl-4 text-sm font-semibold ${types?.length ? 'pr-1' : 'pr-4'}`}
                    >
                      {label}
                    </Link>
                    {!!types?.length && (
                      <button
                        type="button"
                        className="store-nav-control grid size-9 place-items-center"
                        aria-label={`Loại sản phẩm trong ${label}`}
                        aria-expanded={openCategory?.to === to}
                        aria-controls={openCategory?.to === to ? 'store-category-types' : undefined}
                        onClick={(event) => {
                          const keyboard = event.detail === 0
                          if (openCategory?.to === to && (!keyboard || openCategory.keyboard)) {
                            setOpenCategory(null)
                          } else {
                            showCategoryTypes({ to, label, types }, event.currentTarget.parentElement, keyboard)
                          }
                        }}
                      >
                        <ChevronDown size={15} className={openCategory?.to === to ? 'rotate-180' : ''} aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <Link
                to={PROMOTION_PATH}
                aria-current={promotionActive ? 'page' : undefined}
                aria-label={PROMOTION_TITLE}
                title={PROMOTION_TITLE}
                data-highlighted={promotionActive}
                data-promotion="true"
                className={`store-nav-item store-nav-control inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold motion-safe:transition-colors lg:px-4 ${compact ? 'ml-auto' : ''}`}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setOpenCategory(null)
                }}
              >
                <picture className="shrink-0">
                  <source media="(prefers-reduced-motion: reduce)" srcSet="/images/promotion-flame.png" />
                  <img src="/images/promotion-flame.gif" alt="" width={15} height={17} className="block h-auto w-5" />
                </picture>
                <span>{PROMOTION_TITLE}</span>
              </Link>
              {openCategory && (
                <ul
                  id="store-category-types"
                  aria-label={`Loại sản phẩm trong ${openCategory.label}`}
                  className="absolute top-full z-50 max-h-[50dvh] w-[min(17rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-blue-100 bg-white p-1.5 shadow-lg"
                  style={{ left: `clamp(0px, ${openCategory.left}px, max(0px, calc(100% - 17rem)))` }}
                >
                  {openCategory.types.map((type, index) => (
                    <li key={type}>
                      <Link ref={index === 0 ? firstTypeLink : undefined} to={`${openCategory.to}&productType=${encodeURIComponent(type)}`} aria-current={activeType === type && openCategory.to === `/products?categoryId=${activeCategory}` ? 'page' : undefined} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink aria-[current=page]:bg-blue-50">
                        {type}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </nav>
          </div>
        </div>
      </header>
    </>
  )
}

function Footer({ footerRef }) {
  return (
    <footer ref={footerRef} className="mt-0">
      <div className="store-footer-surface text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:grid-cols-2 sm:gap-10 sm:py-16 lg:grid-cols-3">
          <div id="store-location" className="scroll-mt-[var(--store-header-clearance)]">
            <Logo light />
            <p className="mt-3 text-sm leading-relaxed text-blue-50">
              Không gian văn phòng phẩm tinh tế cho học tập, sáng tạo và công việc mỗi ngày.
            </p>
            <ul className="mt-4 space-y-2 text-sm text-blue-50">
              <li className="flex items-start gap-2">
                <MapPin size={16} className="mt-0.5 shrink-0" /> 1 Võ Văn Ngân, Thủ Đức, TP.HCM
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} /> <a href={SUPPORT_LINK} className="hover:text-white">{SUPPORT_PHONE}</a>
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} /> support@vpp.vn
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-semibold tracking-wide text-white">Về {SHOP_NAME}</h3>
            <ul className="space-y-2 text-sm text-blue-50">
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
            <ul className="space-y-2 text-sm text-blue-50">
              <li>Thanh toán khi nhận hàng (COD)</li>
              <li>Kiểm tra hàng trước khi thanh toán</li>
              <li>Đổi trả khi lỗi nhà sản xuất</li>
              <li>Hỗ trợ chọn sản phẩm qua AI</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/20 px-4 py-5 pb-24 text-center text-xs text-blue-50 sm:pb-5">
          © {new Date().getFullYear()} {SHOP_NAME}. Đồ án môn Lập trình Web Java.
        </div>
      </div>
    </footer>
  )
}

export default function CustomerLayout() {
  const { pathname } = useLocation()
  const footerRef = useRef(null)
  const isHome = pathname === '/'
  const isOrdersList = /^\/account\/orders\/?$/i.test(pathname)
  const isAuth = /^\/(login|register|forgot-password|reset-password)\/?$/i.test(pathname)
  const showSnow = isHome || pathname === '/products' || pathname.startsWith('/products/')
  const [snowEnabled, setSnowEnabled] = useState(false)

  return (
    <div className="storefront flex min-h-screen flex-col" data-orders-list={isOrdersList}>
      <Header sticky={!isOrdersList} showSnow={showSnow} snowEnabled={snowEnabled} onToggleSnow={() => setSnowEnabled((enabled) => !enabled)} />
      {showSnow && snowEnabled && <WinterSnow />}
      <main className={`w-full flex-1 ${isAuth ? 'auth-main flex flex-col' : isHome ? '' : 'mx-auto max-w-7xl px-4 py-6'}`}>
        <RouteContent><Outlet /></RouteContent>
      </main>
      <Footer footerRef={footerRef} />
      <ChatWidget footerRef={footerRef} />
    </div>
  )
}
