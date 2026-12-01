import { Link } from 'react-router-dom'
import { ShoppingBag } from 'lucide-react'
import ProductImage from './ProductImage'
import { formatMoney } from '../utils/format'
import { useCart } from '../context/CartContext'

const LOW_STOCK = 10

export default function ProductCard({ product }) {
  const { addItem, busy } = useCart()
  const soldOut = product.quantity <= 0
  const lowStock = !soldOut && product.quantity <= LOW_STOCK

  return (
    <div className="store-product card group flex min-w-0 flex-col overflow-hidden transition hover:border-blue-400 hover:shadow-md">
      <Link to={`/products/${product.id}`} className="relative block overflow-hidden bg-paper">
        <ProductImage product={product} className="aspect-square transition duration-500 group-hover:scale-[1.03]" />
        {soldOut && (
          <span className="absolute left-3 top-3 rounded-full bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-white">
            Hết hàng
          </span>
        )}
        {lowStock && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm">
            Chỉ còn {product.quantity}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <span className="text-xs font-medium text-slate-600">{product.categoryName}</span>
        <Link
          to={`/products/${product.id}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-ink hover:opacity-80"
          title={product.name}
        >
          {product.name}
        </Link>

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <span className="text-base font-bold text-[#2348ab] sm:text-lg">{formatMoney(product.price)}</span>
          <button
            type="button"
            disabled={soldOut || busy}
            onClick={() => addItem(product, 1)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2 py-2.5 text-sm font-semibold leading-tight text-ink transition hover:border-ink hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-600"
            aria-label={`Thêm ${product.name} vào giỏ hàng`}
            title={soldOut ? 'Hết hàng' : 'Thêm vào giỏ hàng'}
          >
            <ShoppingBag size={16} className="shrink-0" aria-hidden="true" /> {soldOut ? 'Hết hàng' : 'Thêm vào giỏ'}
          </button>
        </div>
      </div>
    </div>
  )
}
