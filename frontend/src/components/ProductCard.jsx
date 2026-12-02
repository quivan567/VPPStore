import { Link } from 'react-router-dom'
import { Loader2, ShoppingCart } from 'lucide-react'
import ProductImage from './ProductImage'
import ProductPrice from './ProductPrice'
import { useCart } from '../context/CartContext'
import { storeCategoryName } from '../utils/constants'

const LOW_STOCK = 10

export default function ProductCard({ product }) {
  const { addItem, addingProductIds } = useCart()
  const adding = addingProductIds.has(product.id)
  const soldOut = product.quantity <= 0
  const lowStock = !soldOut && product.quantity <= LOW_STOCK
  const stockLabel = soldOut ? 'Hết hàng' : lowStock ? `Còn ${product.quantity}` : null

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-300 hover:shadow-sm">
      <Link
        to={`/products/${product.id}`}
        className="flex flex-col focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
      >
        <div className="catalog-product-image relative overflow-hidden border-b border-slate-100" aria-hidden="true">
          <ProductImage product={product} className="aspect-[4/3] bg-white p-2 sm:p-3" emojiSize="text-4xl" />
          {stockLabel && (
            <span className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-xs font-semibold ${soldOut ? 'bg-slate-800 text-white' : 'bg-amber-100 text-amber-900'}`}>
              {stockLabel}
            </span>
          )}
        </div>
        <div className="px-2.5 pt-2.5 sm:px-3 sm:pt-3">
          <p className="truncate text-xs text-slate-600">{storeCategoryName(product.categoryName)}</p>
          <h3 className="mt-0.5 line-clamp-2 h-10 text-sm font-semibold leading-5 text-slate-900 group-hover:text-ink" title={product.name}>
            {product.name}
          </h3>
          {stockLabel && <span className="sr-only">{stockLabel}</span>}
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col px-2.5 pt-1 pb-2.5 sm:px-3 sm:pb-3">
        <ProductPrice price={product.price} originalPrice={product.originalPrice} />
        <div className="mt-auto flex min-h-12 items-start pt-2">
          {!soldOut && (
            <button
              type="button"
              aria-disabled={adding}
              aria-busy={adding}
              onClick={() => !adding && addItem(product, 1)}
              className="btn h-10 min-w-10 rounded-lg bg-blue-50 px-2! py-1! text-ink hover:bg-ink hover:text-white aria-busy:cursor-wait"
              aria-label={`${adding ? 'Đang thêm' : 'Thêm'} ${product.name} vào giỏ hàng`}
              title="Thêm vào giỏ hàng"
            >
              <span className="grid size-[17px] shrink-0 place-items-center" aria-hidden="true">
                {adding ? <Loader2 size={17} className="motion-safe:animate-spin" /> : <ShoppingCart size={17} />}
              </span>
              <span className="hidden whitespace-nowrap min-[420px]:grid" aria-hidden="true">
                <span className={`col-start-1 row-start-1 ${adding ? 'invisible' : ''}`}>Thêm</span>
                <span className={`col-start-1 row-start-1 ${adding ? '' : 'invisible'}`}>Đang thêm</span>
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
