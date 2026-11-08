import { useState } from 'react'
import { CATEGORY_EMOJI } from '../utils/constants'

const GRADIENTS = [
  'from-blue-100 to-sky-200',
  'from-emerald-100 to-teal-200',
  'from-amber-100 to-orange-200',
  'from-violet-100 to-indigo-200',
  'from-rose-100 to-pink-200',
]

/** Anh san pham; neu khong co anh / loi tai anh thi hien khoi mau + bieu tuong theo loai. */
export default function ProductImage({ product, className = '', emojiSize = 'text-5xl' }) {
  const [broken, setBroken] = useState(false)
  const showImg = product?.imageUrl && !broken
  const gradient = GRADIENTS[(product?.categoryId ?? 0) % GRADIENTS.length]

  return (
    <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
      {showImg ? (
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          onError={() => setBroken(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradient}`}>
          <span className={emojiSize} role="img" aria-label={product?.categoryName ?? 'Sản phẩm'}>
            {CATEGORY_EMOJI[product?.categoryName] ?? '🛍️'}
          </span>
        </div>
      )}
    </div>
  )
}
