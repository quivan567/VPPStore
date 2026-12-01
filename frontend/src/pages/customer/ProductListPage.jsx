import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronRight, Grid2X2, PackageSearch, SlidersHorizontal, X } from 'lucide-react'
import { catalogApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import ProductCard from '../../components/ProductCard'
import { EmptyState, ErrorState, Pagination } from '../../components/ui'
import { trackEvent } from '../../utils/tracking'

const PAGE_SIZE = 12
const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4'
const SORTS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá tăng dần' },
  { value: 'price_desc', label: 'Giá giảm dần' },
  { value: 'name', label: 'Tên A – Z' },
]
const PRICES = [
  { minPrice: '', maxPrice: '', label: 'Mọi mức giá' },
  { minPrice: '', maxPrice: '49999', label: 'Dưới 50.000 ₫' },
  { minPrice: '50000', maxPrice: '99999', label: '50.000 ₫ đến dưới 100.000 ₫' },
  { minPrice: '100000', maxPrice: '', label: 'Từ 100.000 ₫' },
]

function Skeleton() {
  return (
    <div className={GRID} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="card animate-pulse overflow-hidden">
          <div className="aspect-square bg-slate-100" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 rounded bg-slate-100" />
            <div className="h-4 rounded bg-slate-100" />
            <div className="h-8 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ProductListPage() {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const q = params.get('q') ?? ''
  const categoryId = params.get('categoryId') ?? ''
  const sort = SORTS.find(({ value }) => value === params.get('sort'))?.value ?? 'newest'
  const rawPage = Number(params.get('page') ?? 0)
  const page = Number.isInteger(rawPage) && rawPage >= 0 && rawPage <= 2147483647 ? rawPage : 0
  const minPrice = params.get('minPrice') ?? ''
  const maxPrice = params.get('maxPrice') ?? ''
  const activePrice = PRICES.find((price) => price.minPrice === minPrice && price.maxPrice === maxPrice)
  const isPriceFiltered = Boolean(minPrice || maxPrice)

  const cats = useAsync(() => catalogApi.categories(), [])
  const { data, loading, error, reload } = useAsync(
    () => catalogApi.products({
      q, categoryId: categoryId || undefined, minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined, sort, page, size: PAGE_SIZE,
    }),
    [q, categoryId, minPrice, maxPrice, sort, page],
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page, categoryId, q])

  useEffect(() => {
    if (q) trackEvent('search_results', { term: q })
  }, [q])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([key, value]) => {
      if (value === '') next.delete(key)
      else next.set(key, String(value))
    })
    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  const activeCat = (cats.data ?? []).find((category) => String(category.id) === categoryId)
  const items = data?.content ?? []
  const title = activeCat?.name ?? 'Văn phòng phẩm'
  const categoryOptions = [{ id: '', name: 'Tất cả sản phẩm' }, ...(cats.data ?? [])]

  return (
    <>
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-600" aria-label="Đường dẫn">
        <Link to="/" className="hover:text-ink hover:underline">Trang chủ</Link>
        <ChevronRight size={14} aria-hidden="true" />
        {activeCat ? (
          <>
            <Link to="/products" className="hover:text-ink hover:underline">Văn phòng phẩm</Link>
            <ChevronRight size={14} aria-hidden="true" />
          </>
        ) : null}
        <span className="font-semibold text-ink" aria-current="page">{title}</span>
      </nav>

      <div className="catalog-banner mb-6 flex overflow-hidden rounded-2xl bg-ink text-white sm:mb-8">
        <div className="relative z-10 self-center px-5 py-9 sm:px-9 sm:py-11">
          <h1 className="text-3xl font-bold leading-tight sm:text-5xl">{title}</h1>
          {!activeCat && <p className="mt-3 text-blue-100">Đồ dùng cho góc học tập và bàn làm việc.</p>}
        </div>
        <img src="/images/promo-notebook.jpg" alt="" className="catalog-banner-image" />
      </div>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[224px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-40 lg:self-start">
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            className="btn-secondary w-full justify-between lg:hidden"
            aria-expanded={filtersOpen}
            aria-controls="catalog-filters"
          >
            <span className="flex items-center gap-2"><SlidersHorizontal size={17} /> Bộ lọc</span>
            <ChevronDown size={17} className={filtersOpen ? 'rotate-180' : ''} />
          </button>
          <div id="catalog-filters" className={`card mt-3 p-4 lg:mt-0 lg:block ${filtersOpen ? '' : 'hidden'}`}>
            <h2 className="mb-4 hidden items-center gap-2 border-b border-slate-200 pb-4 text-base font-bold text-ink lg:flex">
              <SlidersHorizontal size={17} /> Bộ lọc
            </h2>
            <fieldset>
              <legend className="mb-2 flex items-center gap-2 text-sm font-bold text-ink"><Grid2X2 size={15} /> Danh mục</legend>
              {categoryOptions.map((category) => (
                <label key={category.id} className="catalog-filter-option">
                  <input type="radio" name="catalog-category" checked={String(category.id) === categoryId}
                    onChange={() => update({ categoryId: category.id })} />
                  {category.name}
                </label>
              ))}
              {cats.error && (
                <button type="button" className="mt-2 text-sm font-semibold text-ink underline" onClick={cats.reload}>
                  Tải lại danh mục
                </button>
              )}
            </fieldset>
            <fieldset className="mt-4">
              <legend className="mb-2 w-full border-t border-slate-200 pt-4 text-sm font-bold text-ink">Khoảng giá</legend>
              {PRICES.map(({ minPrice, maxPrice, label }) => (
                <label key={label} className="catalog-filter-option">
                  <input type="radio" name="catalog-price" checked={activePrice?.label === label}
                    onChange={() => update({ minPrice, maxPrice })} />
                  {label}
                </label>
              ))}
            </fieldset>
          </div>
        </aside>

        <section aria-label="Danh sách sản phẩm">
          <div className="card mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <p className="min-w-0 break-words text-sm text-slate-600" aria-live="polite">
              {loading ? 'Đang tải sản phẩm…' : error ? 'Không tải được sản phẩm' : <strong className="text-ink">{data?.totalElements ?? 0} sản phẩm</strong>}
              {q && <> cho từ khóa <strong>“{q}”</strong></>}
            </p>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              Sắp xếp
              <span className="relative">
                <select className="input w-auto appearance-none py-2 pr-9 font-semibold" value={sort} onChange={(e) => update({ sort: e.target.value })}>
                  {SORTS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
                <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
              </span>
            </label>
          </div>
          {(q || categoryId || isPriceFiltered) && (
            <div className="mb-4 flex flex-wrap gap-2">
              {q && <button type="button" className="catalog-chip" onClick={() => update({ q: '' })}>Xóa tìm kiếm <X size={14} /></button>}
              {categoryId && <button type="button" className="catalog-chip" onClick={() => update({ categoryId: '' })}>{activeCat?.name ?? 'Xóa danh mục'} <X size={14} /></button>}
              {isPriceFiltered && (
                <button type="button" className="catalog-chip" onClick={() => update({ minPrice: '', maxPrice: '' })}>
                  {activePrice?.label ?? 'Xóa khoảng giá'} <X size={14} />
                </button>
              )}
            </div>
          )}

          {loading ? (
            <Skeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : items.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={PackageSearch}
                title="Không tìm thấy sản phẩm"
                description="Thử đổi từ khóa hoặc điều chỉnh bộ lọc."
                action={<button type="button" className="btn-primary" onClick={() => setParams({})}>Xem tất cả sản phẩm</button>}
              />
            </div>
          ) : (
            <>
              <div className={GRID}>{items.map((product) => <ProductCard key={product.id} product={product} />)}</div>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={(next) => update({ page: next })} />
            </>
          )}
        </section>
      </div>
    </>
  )
}
