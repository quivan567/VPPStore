import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ShoppingCart, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { formatMoney } from '../utils/format'
import ProductImage from './ProductImage'
import { ErrorState, Spinner } from './ui'

export default function CartPreview({ compact = false }) {
  const { isAuthenticated } = useAuth()
  const { cart, loading, loadError, refresh } = useCart()
  const { key } = useLocation()
  const [open, setOpen] = useState(false)
  const wrapper = useRef(null)
  const trigger = useRef(null)
  const count = cart.totalQuantity
  const close = () => setOpen(false)

  useEffect(() => setOpen(false), [key])

  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event) => {
      if (!wrapper.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePress)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePress)
  }, [open])

  const closeAndFocus = () => {
    close()
    trigger.current?.focus()
  }

  return (
    <div
      ref={wrapper}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') closeAndFocus()
      }}
    >
      <button
        type="button"
        ref={trigger}
        onClick={() => setOpen((visible) => !visible)}
        aria-expanded={open}
        aria-controls="store-cart-preview"
        aria-label={`Giỏ hàng (${count} sản phẩm)`}
        title={compact ? 'Giỏ hàng' : undefined}
        className={`inline-flex items-center text-sm font-semibold ${compact ? 'store-toolbar-action size-10 justify-center aria-expanded:bg-blue-100' : 'min-h-11 gap-3 rounded-lg px-3 text-ink hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink aria-expanded:bg-blue-50 motion-safe:transition-colors motion-safe:duration-200'}`}
      >
        <span className="relative grid size-6 shrink-0 place-items-center" aria-hidden="true">
          <ShoppingCart size={23} strokeWidth={2.15} />
          {count > 0 && (
            <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] leading-none font-bold text-white tabular-nums ring-2 ring-white">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </span>
        {!compact && <span className="hidden whitespace-nowrap md:inline">Giỏ hàng</span>}
      </button>

      <section
        id="store-cart-preview"
        aria-labelledby="store-cart-heading"
        hidden={!open}
        className={`absolute top-full right-0 z-50 mt-3 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-[0_16px_48px_-12px_rgba(16,31,60,0.28)] ${open ? 'surface-enter' : ''} ${compact ? 'max-md:fixed max-md:inset-x-4 max-md:top-[var(--store-header-nav-height)] max-md:mt-1 max-md:w-auto' : ''}`}
      >
        {open && (
          <div className="flex max-h-[min(32rem,calc(100dvh-7rem))] min-h-0 flex-col">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
              <div>
                <h2 id="store-cart-heading" className="text-lg font-bold text-ink">Giỏ hàng</h2>
                {count > 0 && <p className="text-sm text-slate-600">{count} sản phẩm</p>}
              </div>
              <button
                type="button"
                aria-label="Đóng giỏ hàng"
                onClick={closeAndFocus}
                className="grid size-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-ink"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            {loading ? (
              <Spinner className="min-h-0 overflow-y-auto py-8" label="Đang tải giỏ hàng…" />
            ) : loadError ? (
              <ErrorState message={loadError} onRetry={() => refresh()} />
            ) : cart.items.length === 0 ? (
              <div className="min-h-0 overflow-y-auto px-5 py-6 text-center">
                <ShoppingCart size={26} className="mx-auto mb-3 text-ink" aria-hidden="true" />
                <p className="font-semibold">{isAuthenticated ? 'Giỏ hàng đang trống' : 'Đăng nhập để xem giỏ hàng'}</p>
                <Link to={isAuthenticated ? '/products' : '/login'} onClick={close} className="btn-primary mt-4">
                  {isAuthenticated ? 'Khám phá sản phẩm' : 'Đăng nhập'}
                </Link>
              </div>
            ) : (
              <>
                <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain px-4">
                  {cart.items.map((item) => (
                    <li key={item.productId} className="flex items-center gap-3 py-3">
                      <ProductImage product={item} className="size-14 shrink-0 rounded-lg" emojiSize="text-xl" />
                      <div className="min-w-0 flex-1">
                        <Link to={`/products/${item.productId}`} onClick={close} className="line-clamp-2 text-sm font-semibold leading-snug text-ink hover:underline">
                          {item.name}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm">
                          <span className="text-slate-600">{item.quantity} × {formatMoney(item.unitPrice)}</span>
                          <span className="font-semibold tabular-nums text-slate-900">{formatMoney(item.subtotal)}</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="shrink-0 rounded-b-2xl border-t border-slate-100 bg-slate-50 px-4 py-3.5">
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-slate-600">Tạm tính</span>
                    <span className="text-lg font-bold tabular-nums text-ink">{formatMoney(cart.totalAmount)}</span>
                  </div>
                  <Link to="/cart" onClick={close} className="btn-primary w-full rounded-xl">Xem giỏ hàng</Link>
                </div>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
