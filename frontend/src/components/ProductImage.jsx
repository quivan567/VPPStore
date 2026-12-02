import { useState } from 'react'
import { CATEGORY_EMOJI } from '../utils/constants'

const GRADIENTS = [
  'from-[#e8eef3] to-[#d7e0ea]',
  'from-[#ebe4da] to-[#ddd2c2]',
  'from-[#e7efe6] to-[#cfdccb]',
  'from-[#f0e6dc] to-[#e0d0c0]',
  'from-[#ece8f0] to-[#d9d2e0]',
]

/** Anh san pham; neu khong co anh / loi tai anh thi hien khoi mau + bieu tuong theo loai. */
export default function ProductImage({
  product,
  className = '',
  emojiSize = 'text-5xl',
  fit = 'cover',
  decorative = false,
  onImageError,
}) {
  const [failedSources, setFailedSources] = useState([])
  const original = product?.imageUrl
  // Các giỏ hàng và danh mục demo cũ có thể còn lưu đường dẫn ảnh SVG.
  const source = /^\/products\/p(?:0[1-9]|[12]\d|3[0-2])\.svg$/.test(original)
    ? original.replace(/\.svg$/, '.jpg')
    : original
  const image = source && !failedSources.includes(source) ? source : null
  const gradient = GRADIENTS[(product?.categoryId ?? 0) % GRADIENTS.length]

  return (
    <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
      {image ? (
        <img
          src={image}
          alt={decorative ? '' : product.name}
          loading="lazy"
          onError={() => {
            setFailedSources((sources) => [...sources, image])
            onImageError?.()
          }}
          className={`block h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
        />
      ) : !decorative && (
        <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradient}`}>
          <span className={emojiSize} role="img" aria-label={product?.categoryName ?? 'Sản phẩm'}>
            {CATEGORY_EMOJI[product?.categoryName] ?? '🛍️'}
          </span>
        </div>
      )}
    </div>
  )
}
