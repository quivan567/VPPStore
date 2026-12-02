import { formatMoney } from '../utils/format'

export default function ProductPrice({ price, originalPrice, large = false }) {
  const onSale = Number(originalPrice) > Number(price)
  const discount = onSale ? Math.floor(100 * (Number(originalPrice) - Number(price)) / Number(originalPrice)) : 0
  const priceSize = large ? 'text-3xl font-extrabold' : 'text-base font-bold sm:text-lg'

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 whitespace-nowrap tabular-nums">
      <span className={`${priceSize} ${large || onSale ? 'text-red-700' : 'text-ink'}`}>
        {onSale && <span className="sr-only">Giá khuyến mãi </span>}
        {formatMoney(price)}
      </span>
      {onSale && (
        <span className="inline-flex items-baseline gap-x-1.5">
          <span className="text-xs text-slate-600 sm:text-sm">
            <span className="sr-only">Giá gốc </span>
            <del>{formatMoney(originalPrice)}</del>
          </span>
          <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-700">
            {discount > 0 ? `−${discount}%` : 'Giảm giá'}
          </span>
        </span>
      )}
    </div>
  )
}
