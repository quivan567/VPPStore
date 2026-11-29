/** Nguong canh bao ton kho (khop backend AdminProductService.LOW_STOCK_THRESHOLD). */
export const LOW_STOCK_THRESHOLD = 20

export function productSku(id) {
  return id != null ? `SP-${id}` : '—'
}

/** in | low | out */
export function stockLevel(quantity) {
  const q = Number(quantity) || 0
  if (q <= 0) return 'out'
  if (q <= LOW_STOCK_THRESHOLD) return 'low'
  return 'in'
}

export const STOCK_LABEL = {
  in: { label: 'Còn hàng', badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200', text: 'text-emerald-600' },
  low: { label: 'Sắp hết hàng', badge: 'bg-amber-100 text-amber-800 ring-amber-200', text: 'text-amber-600' },
  out: { label: 'Hết hàng', badge: 'bg-red-100 text-red-800 ring-red-200', text: 'text-red-600' },
}
