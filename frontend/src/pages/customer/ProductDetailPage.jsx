import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarClock, ChevronRight, Loader2, ShoppingBag, ShoppingCart } from 'lucide-react'
import { catalogApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import { useCart } from '../../context/CartContext'
import ProductImage from '../../components/ProductImage'
import ProductCard from '../../components/ProductCard'
import ProductGridSkeleton from '../../components/ProductGridSkeleton'
import { EmptyState, ErrorState, QuantityInput } from '../../components/ui'
import ProductPrice from '../../components/ProductPrice'
import { trackEvent } from '../../utils/tracking'
import { storeCategoryName } from '../../utils/constants'
import { formatPromotionTime } from '../../utils/promotionPricing'

const RELATED_GRID = 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4'

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addItem, addingProductIds, cart } = useCart()
  const [qty, setQty] = useState(1)
  const [cartAction, setCartAction] = useState(null)

  const { data: product, loading, error, reload } = useAsync(() => catalogApi.product(id), [id])
  const related = useAsync(
    () => (product ? catalogApi.products({ categoryId: product.categoryId, size: 5 }) : Promise.resolve(null)),
    [product?.categoryId],
  )

  useEffect(() => {
    setQty(1)
  }, [id])

  const productId = product?.id
  const productName = product?.name
  const promotionEndsAt = product?.promotion?.endsAt
  useEffect(() => {
    if (productId != null) trackEvent('view_product', { productId, name: productName })
  }, [productId, productName])

  useEffect(() => {
    if (!promotionEndsAt) return
    let timer
    const refreshAtEnd = () => {
      const remaining = Date.parse(promotionEndsAt) - Date.now()
      if (remaining <= 0) {
        reload({ quiet: true })
      } else {
        timer = window.setTimeout(refreshAtEnd, Math.min(remaining + 250, 2147483647))
      }
    }
    refreshAtEnd()
    return () => window.clearTimeout(timer)
  }, [promotionEndsAt, reload])

  if (loading) {
    return (
      <div>
        <span role="status" className="sr-only">Đang tải sản phẩm…</span>
        <div className="motion-safe:animate-pulse" aria-hidden="true">
          <div className="mb-4 h-5 w-1/2 rounded bg-slate-200 sm:w-1/3" />
          <div className="card grid gap-8 p-4 sm:p-6 md:grid-cols-2">
            <div className="aspect-square rounded-xl bg-slate-100" />
            <div className="space-y-4">
              <div className="h-4 w-1/4 rounded bg-slate-100" />
              <div className="h-8 w-3/4 rounded bg-slate-100" />
              <div className="h-8 w-1/3 rounded bg-slate-100" />
              <div className="h-4 w-1/2 rounded bg-slate-100" />
              <div className="h-11 w-2/3 rounded-xl bg-slate-100" />
            </div>
          </div>
        </div>
      </div>
    )
  }
  if (error || !product) {
    return (
      <div className="card">
        {error && !error.includes('Không tìm thấy') ? (
          <ErrorState message={error} onRetry={reload} />
        ) : (
          <EmptyState
            icon={ShoppingBag}
            title="Không tìm thấy sản phẩm"
            description="Sản phẩm không tồn tại hoặc đã ngừng kinh doanh."
            action={
              <Link to="/products" className="btn-primary">
                Xem sản phẩm khác
              </Link>
            }
          />
        )}
      </div>
    )
  }

  const inCart = cart.items.find((i) => i.productId === product.id)?.quantity ?? 0
  const available = Math.max(product.quantity - inCart, 0)
  const soldOut = product.quantity <= 0
  const unavailable = soldOut || available === 0
  const adding = addingProductIds.has(product.id) || cartAction !== null
  const relatedItems = (related.data?.content ?? []).filter((p) => p.id !== product.id).slice(0, 4)

  const add = async (action) => {
    if (unavailable || adding) return
    setCartAction(action)
    try {
      if (await addItem(product, qty)) {
        setQty(1)
        if (action === 'buy') navigate('/cart')
      }
    } finally {
      setCartAction(null)
    }
  }

  return (
    <div>
      <nav className="mb-4 flex flex-wrap items-center gap-1 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink hover:underline">Trang chủ</Link>
        <ChevronRight size={14} />
        <Link to="/products" className="hover:text-ink hover:underline">Sản phẩm</Link>
        <ChevronRight size={14} />
        <Link to={`/products?categoryId=${product.categoryId}`} className="hover:text-ink hover:underline">{storeCategoryName(product.categoryName)}</Link>
        <ChevronRight size={14} />
        <span className="line-clamp-1 text-slate-700">{product.name}</span>
      </nav>

      <div className="card grid gap-8 p-4 sm:p-6 md:grid-cols-2">
        <ProductImage product={product} className="aspect-square rounded-xl" emojiSize="text-8xl" />
        <div className="flex flex-col">
          <Link to={`/products?categoryId=${product.categoryId}`} className="text-sm font-medium text-ink hover:underline">
            {storeCategoryName(product.categoryName)}
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-800">{product.name}</h1>
          <p className="mt-0.5 text-xs text-slate-400">Mã sản phẩm: SP{String(product.id).padStart(4, '0')}</p>
          {(product.brand || product.productType) && (
            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
              {product.brand && <div><dt className="inline">Nhãn hàng </dt><dd className="inline font-semibold text-ink">{product.brand}</dd></div>}
              {product.productType && <div><dt className="inline">Loại </dt><dd className="inline font-semibold text-ink">{product.productType}</dd></div>}
            </dl>
          )}

          <div className="mt-4">
            <ProductPrice price={product.price} originalPrice={product.originalPrice} large />
            {promotionEndsAt && (
              <div className="mt-2 flex items-start gap-2 text-sm text-slate-700">
                <CalendarClock size={16} className="mt-0.5 shrink-0 text-ink" aria-hidden="true" />
                <p className="min-w-0 break-words">
                  <strong className="text-ink">{product.promotion.name}</strong>
                  {' · Ưu đãi đến '}<time dateTime={promotionEndsAt}>{formatPromotionTime(promotionEndsAt)}</time>
                </p>
              </div>
            )}
          </div>

          <p className="mt-3 text-sm">
            {soldOut ? (
              <span className="font-semibold text-red-600">Hết hàng</span>
            ) : (
              <span className="text-slate-600">
                Còn <strong className="text-emerald-600">{product.quantity}</strong> sản phẩm trong kho
              </span>
            )}
          </p>

          <div className="mt-5 flex items-center gap-4">
            <span className="text-sm font-medium text-slate-700">Số lượng</span>
            <QuantityInput value={qty} min={1} max={Math.max(available, 1)} onChange={setQty} disabled={unavailable || adding} />
          </div>
          {inCart > 0 && <p className="mt-2 text-xs text-slate-500">Bạn đã có {inCart} sản phẩm này trong giỏ hàng.</p>}

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn-secondary flex-1 py-3 aria-busy:cursor-wait sm:flex-none"
              disabled={unavailable} aria-disabled={unavailable || adding} aria-busy={cartAction === 'add'}
              aria-label={cartAction === 'add' ? 'Đang thêm vào giỏ' : 'Thêm vào giỏ'} onClick={() => add('add')}>
              {cartAction === 'add' ? <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" /> : <ShoppingCart size={18} aria-hidden="true" />}
              <span className="grid whitespace-nowrap" aria-hidden="true">
                <span className={`col-start-1 row-start-1 ${cartAction === 'add' ? 'invisible' : ''}`}>Thêm vào giỏ</span>
                <span className={`col-start-1 row-start-1 ${cartAction === 'add' ? '' : 'invisible'}`}>Đang thêm</span>
              </span>
            </button>
            <button type="button" className="btn-primary flex-1 py-3 aria-busy:cursor-wait sm:flex-none"
              disabled={unavailable} aria-disabled={unavailable || adding} aria-busy={cartAction === 'buy'}
              aria-label={cartAction === 'buy' ? 'Đang chuẩn bị giỏ hàng' : undefined} onClick={() => add('buy')}>
              {cartAction === 'buy' ? <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" /> : <ShoppingBag size={18} aria-hidden="true" />}
              Mua ngay
            </button>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Mô tả sản phẩm</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{product.description || 'Chưa có mô tả cho sản phẩm này.'}</p>
          </div>
        </div>
      </div>

      {(related.loading || relatedItems.length > 0) && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold text-slate-800">Sản phẩm cùng loại</h2>
          {related.loading ? (
            <ProductGridSkeleton count={4} className={RELATED_GRID} />
          ) : (
            <div className={RELATED_GRID}>
              {relatedItems.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
