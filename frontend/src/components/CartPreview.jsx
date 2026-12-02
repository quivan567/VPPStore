import { Link } from 'react-router-dom'
import { ShoppingCart, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { formatMoney } from '../utils/format'
import ProductImage from './ProductImage'
import { ErrorState, Spinner } from './ui'
import { useHeaderPopover } from './useHeaderPopover'

export default function CartPreview({ compact = false, activePanel, setActivePanel }) {
  const { isAuthenticated } = useAuth()
  const { cart, loading, loadError, refresh } = useCart()
  const { open, close, closeAndFocus, wrapperProps, triggerProps } = useHeaderPopover('cart', activePanel, setActivePanel)
  const count = cart.totalQuantity

  return (
    <div {...wrapperProps} className="md:relative">
      <button
        type="button"
        {...triggerProps}
        aria-controls="store-cart-preview"
        aria-label={`Giỏ hàng (${count} sản phẩm)`}
        title={compact ? 'Giỏ hàng' : undefined}
        className="store-header-action"
      >
        <span className="relative grid size-[22px] shrink-0 place-items-center" aria-hidden="true">
          <ShoppingCart size={22} />
          {count > 0 && (
            <span className="store-header-count">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </span>
        {!compact && <span className="hidden min-w-0 truncate lg:block">Giỏ hàng</span>}
      </button>

      <section
        id="store-cart-preview"
        aria-labelledby="store-cart-heading"
        hidden={!open}
        className={`absolute top-full right-0 z-50 mt-1 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-[0_16px_48px_-12px_rgba(16,31,60,0.28)] ${open ? 'surface-enter' : ''} ${compact ? 'max-md:fixed max-md:inset-x-4 max-md:top-[var(--store-header-nav-height)] max-md:w-auto' : ''}`}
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
