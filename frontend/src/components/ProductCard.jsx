import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import ProductImage from './ProductImage'
import { formatMoney } from '../utils/format'
import { useCart } from '../context/CartContext'

const LOW_STOCK = 10

export default function ProductCard({ product }) {
  const { addItem, busy } = useCart()
  const soldOut = product.quantity <= 0
  const lowStock = !soldOut && product.quantity <= LOW_STOCK

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(27,42,74,0.45)]">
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

      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{product.categoryName}</span>
        <Link
          to={`/products/${product.id}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-ink hover:opacity-80"
          title={product.name}
        >
          {product.name}
        </Link>

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <span className="text-base font-bold text-ink">{formatMoney(product.price)}</span>
          <button
            type="button"
            disabled={soldOut || busy}
            onClick={() => addItem(product, 1)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-ink px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-soft disabled:cursor-not-allowed disabled:bg-slate-300"
            aria-label={`Thêm ${product.name} vào giỏ hàng`}
            title={soldOut ? 'Hết hàng' : 'Thêm vào giỏ hàng'}
          >
            <Plus size={16} /> {soldOut ? 'Hết hàng' : 'Thêm vào giỏ'}
          </button>
        </div>
      </div>
    </div>
  )
}
