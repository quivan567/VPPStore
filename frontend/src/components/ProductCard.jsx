import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Plus, Star } from 'lucide-react'
import toast from 'react-hot-toast'
import ProductImage from './ProductImage'
import { formatMoney } from '../utils/format'
import { useCart } from '../context/CartContext'

function ratingFromId(id) {
  const n = Number(id) || 0
  return 4 + (n % 2 === 0 ? 1 : 0)
}

export default function ProductCard({ product, badge = null }) {
  const { addItem, busy } = useCart()
  const soldOut = product.quantity <= 0
  const [liked, setLiked] = useState(false)
  const stars = ratingFromId(product.id)

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl bg-white transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(27,42,74,0.45)]">
      <Link to={`/products/${product.id}`} className="relative block overflow-hidden bg-paper">
        <ProductImage product={product} className="aspect-square transition duration-500 group-hover:scale-[1.03]" />
        {badge && !soldOut && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm">
            {badge}
          </span>
        )}
        {soldOut && (
          <span className="absolute left-3 top-3 rounded-full bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-white">
            Hết hàng
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setLiked((v) => !v)
            toast.success(liked ? 'Đã bỏ khỏi yêu thích' : 'Đã thêm vào yêu thích')
          }}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-500 shadow-sm transition hover:text-rose-500"
          aria-label="Yêu thích"
        >
          <Heart size={16} className={liked ? 'fill-rose-500 text-rose-500' : ''} />
        </button>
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

        <div className="flex items-center gap-1 text-amber-500">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} size={12} fill={i < stars ? 'currentColor' : 'none'} className={i < stars ? '' : 'text-slate-300'} />
          ))}
        </div>

        <div className="mt-1 flex items-center gap-1.5">
          {['#1b2a4a', '#c4a484', '#7a8b6e'].map((color) => (
            <span key={color} className="h-3.5 w-3.5 rounded-full border border-slate-200" style={{ backgroundColor: color }} />
          ))}
        </div>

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
            <Plus size={16} /> Thêm vào giỏ
          </button>
        </div>
      </div>
    </div>
  )
}
