import { Link } from 'react-router-dom'
import { ShoppingCart } from 'lucide-react'
import ProductImage from './ProductImage'
import { formatMoney } from '../utils/format'
import { useCart } from '../context/CartContext'

export default function ProductCard({ product }) {
  const { addItem, busy } = useCart()
  const soldOut = product.quantity <= 0

  return (
    <div className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/products/${product.id}`} className="relative block">
        <ProductImage product={product} className="aspect-square" />
        {soldOut && (
          <span className="absolute left-2 top-2 rounded-full bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-white">
            Hết hàng
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <span className="text-xs font-medium text-blue-600">{product.categoryName}</span>
        <Link
          to={`/products/${product.id}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-medium text-slate-800 hover:text-blue-600"
          title={product.name}
        >
          {product.name}
        </Link>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="text-base font-bold text-red-600">{formatMoney(product.price)}</span>
          <button
            type="button"
            disabled={soldOut || busy}
            onClick={() => addItem(product, 1)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            aria-label={`Thêm ${product.name} vào giỏ hàng`}
            title={soldOut ? 'Hết hàng' : 'Thêm vào giỏ hàng'}
          >
            <ShoppingCart size={17} />
          </button>
        </div>
      </div>
    </div>
  )
}
