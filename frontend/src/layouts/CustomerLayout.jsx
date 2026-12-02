import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  BadgeCheck,
  BookOpen,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Search,
  Snowflake,
  Sparkles,
  Truck,
  User as UserIcon,
  UserPlus,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { catalogApi } from '../api'
import AccountIdentity, { AccountAvatar } from '../components/AccountIdentity'
import CartPreview from '../components/CartPreview'
import NotificationBell from '../components/NotificationBell'
import { useAsync } from '../components/useAsync'
import { useHeaderPopover } from '../components/useHeaderPopover'
import { useAuth } from '../context/AuthContext'
import WinterSnow from '../components/WinterSnow'
import { PROMOTION_PATH, PROMOTION_TITLE, SHOP_NAME, storeCategoryName } from '../utils/constants'
import { trackEvent } from '../utils/tracking'
import ChatWidget from '../features/chatbot/ChatWidget'
import { StoreNotificationsProvider } from '../features/notifications/NotificationContext'
import RouteContent from '../routes/RouteContent'

const SUPPORT_PHONE = '0900 000 001'
const SUPPORT_LINK = 'tel:0900000001'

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

function AccountMenu({ compact, activePanel, setActivePanel }) {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const { open, close, wrapperProps, triggerProps } = useHeaderPopover('account', activePanel, setActivePanel)

  const handleLogout = async () => {
    close()
    await logout()
    toast.success('Đã đăng xuất')
    navigate('/')
  }
  const item = 'flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-paper'
  const fullName = user?.fullName?.trim()
  const label = user ? fullName || 'Tài khoản' : 'Đăng nhập / Đăng ký'
  const shortName = fullName?.split(/\s+/).slice(-2).join(' ') || 'Tài khoản'

  return (
    <div {...wrapperProps} className="relative">
      <button
        type="button"
        {...triggerProps}
        className="store-header-action"
        aria-label={label}
        title={compact ? label : undefined}
        aria-controls="store-account-links"
      >
        {user
          ? <AccountAvatar user={user} className="size-[22px] text-xs" />
          : <UserIcon size={22} className="shrink-0" aria-hidden="true" />}
        {!compact && (user
          ? (
            <span className="hidden w-32 shrink-0 text-left lg:block">
              <span className="block text-xs font-medium leading-4">Xin chào,</span>
              <span className="block truncate leading-5">{shortName}</span>
            </span>
          )
          : <span className="hidden min-w-0 leading-tight lg:block">Đăng nhập <span className="block">Đăng ký</span></span>)}
      </button>
      <div id="store-account-links" hidden={!open} className="absolute top-full right-0 z-40 mt-1 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
        {user ? (
          <>
            <div className="border-b border-slate-100 px-4 py-3">
              <AccountIdentity user={user} onEdit={close} wrapName />
            </div>
            {isAdmin && (
              <Link to="/admin" className={item} onClick={close}>
                <LayoutDashboard size={16} /> Trang quản trị
              </Link>
            )}
            <Link to="/account" className={item} onClick={close}>
              <UserIcon size={16} aria-hidden="true" /> Tài khoản của tôi
            </Link>
            <Link to="/account/orders" className={item} onClick={close}>
              <ClipboardList size={16} /> Đơn hàng của tôi
            </Link>
            <button type="button" className={`${item} text-red-600`} onClick={handleLogout}>
              <LogOut size={16} /> Đăng xuất
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={item} onClick={close}>
              <LogIn size={16} aria-hidden="true" /> Đăng nhập
            </Link>
            <Link to="/register" className={item} onClick={close}>
              <UserPlus size={16} aria-hidden="true" /> Đăng ký
            </Link>
          </>
        )}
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
      className="grid h-full"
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
  const [activePanel, setActivePanel] = useState(null)
  const [openCategory, setOpenCategory] = useState(null)
  const navigationRef = useRef(null)
  const categoryTrigger = useRef(null)
  const firstTypeLink = useRef(null)
  const { data: categories } = useAsync(() => catalogApi.categories(), [])
  const { data: classifications, loading: classificationsLoading } = useAsync(() => catalogApi.classifications(), [])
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
  useEffect(() => setActivePanel(null), [key, compact])

  useEffect(() => {
    if (!openCategory) return
    if (openCategory.keyboard) firstTypeLink.current?.focus({ preventScroll: true })
    const closeOutside = (event) => {
      if (!navigationRef.current?.contains(event.target)) setOpenCategory(null)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [openCategory])

  useLayoutEffect(() => {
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
      <div className="store-announcement relative px-10 text-center text-xs font-medium leading-4 text-white sm:leading-5">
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
            <a href="#store-location" className="store-header-location store-header-action" aria-label="Vị trí cửa hàng">
              <MapPin size={22} className="shrink-0" aria-hidden="true" />
              <span className="hidden min-w-0 truncate lg:block">Cửa hàng</span>
            </a>
            <div className={`store-header-actions relative flex items-center gap-1 ${compact ? '' : 'lg:gap-0 lg:divide-x lg:divide-slate-200 lg:border-l lg:border-slate-200'}`}>
              <CartPreview compact={compact} activePanel={activePanel} setActivePanel={setActivePanel} />
              <NotificationBell compact={compact} activePanel={activePanel} setActivePanel={setActivePanel} />
              <AccountMenu compact={compact} activePanel={activePanel} setActivePanel={setActivePanel} />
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

            <nav ref={navigationRef} className="store-header-navigation relative flex min-w-0 items-center self-stretch text-ink" aria-label="Điều hướng cửa hàng" onPointerLeave={(event) => {
              if (event.pointerType === 'mouse' && !openCategory?.keyboard && !document.activeElement?.closest('#store-category-types')) {
                setOpenCategory(null)
              }
            }} onKeyDown={(event) => {
              if (event.key === 'Escape' && openCategory) {
                setOpenCategory(null)
                categoryTrigger.current?.focus()
              }
            }}>
              <ul className={`flex h-full min-w-0 items-center gap-1 overflow-x-auto py-1 [scrollbar-width:thin] lg:gap-2 ${compact ? '' : 'mx-auto'}`} onScroll={() => setOpenCategory(null)}>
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
                      className={`store-nav-control inline-flex min-h-9 items-center whitespace-nowrap pl-4 text-sm font-semibold ${types?.length || (types && classificationsLoading) ? 'pr-1' : 'pr-4'}`}
                    >
                      {label}
                    </Link>
                    {types && classificationsLoading && <span className="size-9" aria-hidden="true" />}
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
                <li className="flex shrink-0 items-center">
                  <Link
                    to={PROMOTION_PATH}
                    aria-current={promotionActive ? 'page' : undefined}
                    aria-label={PROMOTION_TITLE}
                    title={PROMOTION_TITLE}
                    data-highlighted={promotionActive}
                    data-promotion="true"
                    className="store-nav-item store-nav-control inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold motion-safe:transition-colors lg:px-4"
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
                </li>
              </ul>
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
    <StoreNotificationsProvider>
      <div className="storefront flex min-h-screen flex-col" data-orders-list={isOrdersList}>
        <Header sticky={!isOrdersList} showSnow={showSnow} snowEnabled={snowEnabled} onToggleSnow={() => setSnowEnabled((enabled) => !enabled)} />
        {showSnow && snowEnabled && <WinterSnow />}
        <main className={`w-full flex-1 ${isAuth ? 'auth-main flex flex-col' : isHome ? '' : 'mx-auto max-w-7xl px-4 py-6'}`}>
          <RouteContent><Outlet /></RouteContent>
        </main>
        <Footer footerRef={footerRef} />
        <ChatWidget footerRef={footerRef} />
      </div>
    </StoreNotificationsProvider>
  )
}
