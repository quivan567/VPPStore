import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDownWideNarrow, ChevronDown, ChevronRight, PackageSearch, SlidersHorizontal, X } from 'lucide-react'
import { catalogApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import ProductCard from '../../components/ProductCard'
import ProductGridSkeleton from '../../components/ProductGridSkeleton'
import { EmptyState, ErrorState, Pagination } from '../../components/ui'
import { trackEvent } from '../../utils/tracking'
import { PROMOTION_TITLE, storeCategoryName } from '../../utils/constants'

const PAGE_SIZE = 12
const GRID = 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4'
const CATALOG_COLUMNS = 'grid min-w-0 items-start gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-5'
const SORTS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'oldest', label: 'Cũ nhất' },
  { value: 'best_selling', label: 'Bán chạy nhất' },
  { value: 'price_asc', label: 'Giá tăng dần' },
  { value: 'price_desc', label: 'Giá giảm dần' },
  { value: 'name', label: 'Tên A – Z' },
  { value: 'name_desc', label: 'Tên Z – A' },
]
const PRICES = [
  { minPrice: '', maxPrice: '', label: 'Mọi mức giá' },
  { minPrice: '', maxPrice: '19999', label: 'Dưới 20.000 ₫' },
  { minPrice: '20000', maxPrice: '49999', label: '20.000–49.999 ₫' },
  { minPrice: '50000', maxPrice: '99999', label: '50.000–99.999 ₫' },
  { minPrice: '100000', maxPrice: '', label: 'Từ 100.000 ₫' },
]

function SortSelect({ value, onChange }) {
  return (
    <label className="block min-w-0">
      <span className="sr-only">Sắp xếp</span>
      <span className="relative block">
        <ArrowDownWideNarrow size={16} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink" aria-hidden="true" />
        <select
          className="input h-10 appearance-none truncate rounded-lg py-0 pr-7 pl-9 font-medium hover:border-slate-400"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {SORTS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-600" aria-hidden="true" />
      </span>
    </label>
  )
}

function FilterGroup({ label, children }) {
  return (
    <details open className="group rounded-xl border border-slate-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-t-xl px-3 py-2.5 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown size={15} className="-rotate-90 transition-transform group-open:rotate-0" aria-hidden="true" />
      </summary>
      <fieldset className="min-w-0 space-y-0.5 border-t border-slate-100 p-2">
        <legend className="sr-only">{label}</legend>
        {children}
      </fieldset>
    </details>
  )
}

function FilterOption({ label, name, type = 'radio', checked, onChange }) {
  return (
    <label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm text-slate-700 hover:bg-slate-50 has-checked:bg-blue-50 has-checked:font-medium has-checked:text-ink">
      <input type={type} name={name} checked={checked} onChange={onChange} className="size-4 shrink-0 accent-ink" />
      <span className="wrap-anywhere">{label}</span>
    </label>
  )
}

export default function ProductListPage() {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const q = params.get('q') ?? ''
  const categoryId = params.get('categoryId') ?? ''
  const productType = params.get('productType') ?? ''
  const onSale = params.get('onSale') === 'true'
  const brandValues = params.getAll('brand')
  const sort = SORTS.find(({ value }) => value === params.get('sort'))?.value ?? 'newest'
  const rawPage = Number(params.get('page') ?? 0)
  const page = Number.isInteger(rawPage) && rawPage >= 0 && rawPage <= 2147483647 ? rawPage : 0
  const minPrice = params.get('minPrice') ?? ''
  const maxPrice = params.get('maxPrice') ?? ''
  const inStock = params.get('inStock') === 'true'
  const activePrice = PRICES.find((price) => price.minPrice === minPrice && price.maxPrice === maxPrice)
  const isPriceFiltered = Boolean(minPrice || maxPrice)
  const activeFilterCount = Number(isPriceFiltered) + Number(inStock) + brandValues.length

  const cats = useAsync(() => catalogApi.categories(), [])
  const classifications = useAsync(() => catalogApi.classifications(onSale ? { onSale } : undefined), [onSale])
  const { data, loading, error, reload } = useAsync(
    () => catalogApi.products({
      q, categoryId: categoryId || undefined, minPrice: minPrice || undefined,
      productType: productType || undefined, brand: brandValues.length ? brandValues : undefined,
      maxPrice: maxPrice || undefined, inStock: inStock || undefined,
      onSale: onSale || undefined, sort, page, size: PAGE_SIZE,
    }),
    [q, categoryId, productType, JSON.stringify(brandValues), minPrice, maxPrice, inStock, onSale, sort, page],
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page, categoryId, productType, q, onSale])

  useEffect(() => {
    if (q) trackEvent('search_results', { term: q })
  }, [q])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        next.delete(key)
        value.forEach((entry) => next.append(key, entry))
      } else if (value === '') next.delete(key)
      else next.set(key, String(value))
    })
    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  const activeCat = (cats.data ?? []).find((category) => String(category.id) === categoryId)
  const brands = [...new Set([
    ...brandValues,
    ...(classifications.data ?? [])
      .filter((item) => item.brand && (!categoryId || String(item.categoryId) === categoryId) && (!productType || item.productType === productType))
      .map((item) => item.brand),
  ])].sort((a, b) => a.localeCompare(b, 'vi'))
  const items = data?.content ?? []
  const title = onSale ? PROMOTION_TITLE : productType || storeCategoryName(activeCat?.name) || 'Văn phòng phẩm'
  const clearFilters = () => update({ minPrice: '', maxPrice: '', inStock: '', brand: [] })

  return (
    <>
      <nav className="mb-2.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 sm:text-sm" aria-label="Đường dẫn">
        <Link to="/" className="hover:text-ink hover:underline">Trang chủ</Link>
        <ChevronRight size={13} aria-hidden="true" />
        {activeCat && (
          <>
            <Link to="/products" className="hover:text-ink hover:underline">Văn phòng phẩm</Link>
            <ChevronRight size={13} aria-hidden="true" />
          </>
        )}
        {activeCat && productType && (
          <>
            <Link to={`/products?categoryId=${categoryId}`} className="hover:text-ink hover:underline">{storeCategoryName(activeCat.name)}</Link>
            <ChevronRight size={13} aria-hidden="true" />
          </>
        )}
        <span className="font-medium text-ink" aria-current="page">{title}</span>
      </nav>

      <div className="mb-4 min-w-0">
        <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl">{title}</h1>
        <p className="mt-1 wrap-anywhere text-sm text-slate-600" aria-live="polite">
          {loading ? 'Đang tải sản phẩm…' : error ? 'Không tải được sản phẩm' : <strong className="font-semibold text-slate-800">{data?.totalElements ?? 0} sản phẩm</strong>}
          {q && <> cho “{q}”</>}
        </p>
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="hidden items-center gap-2 text-sm font-semibold text-ink lg:flex">
          <SlidersHorizontal size={16} aria-hidden="true" /> Bộ lọc
        </h2>
        <button
          type="button"
          className="btn-secondary min-h-10 justify-between px-2.5 lg:hidden"
          aria-expanded={filtersOpen}
          aria-controls="catalog-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal size={16} aria-hidden="true" /> Bộ lọc{activeFilterCount > 0 && ` (${activeFilterCount})`}
          </span>
          <ChevronDown size={14} className={filtersOpen ? 'rotate-180' : ''} aria-hidden="true" />
        </button>
        <SortSelect value={sort} onChange={(value) => update({ sort: value })} />
      </div>

      {activeFilterCount > 0 && (
        <div className={`${CATALOG_COLUMNS} mb-3 sm:mb-4`}>
          <div className="flex min-w-0 flex-wrap items-center gap-2 lg:col-start-2" aria-label="Bộ lọc đang áp dụng" role="group">
            {isPriceFiltered && (
              <button type="button" className="catalog-chip" aria-label="Xóa bộ lọc khoảng giá" onClick={() => update({ minPrice: '', maxPrice: '' })}>
                {activePrice?.label ?? 'Giá tùy chỉnh'} <X size={14} className="shrink-0" aria-hidden="true" />
              </button>
            )}
            {inStock && (
              <button type="button" className="catalog-chip" aria-label="Xóa bộ lọc còn hàng" onClick={() => update({ inStock: '' })}>
                Còn hàng <X size={14} className="shrink-0" aria-hidden="true" />
              </button>
            )}
            {brandValues.map((brand) => (
              <button key={brand} type="button" className="catalog-chip" aria-label={`Bỏ nhãn hàng ${brand}`} onClick={() => update({ brand: brandValues.filter((value) => value !== brand) })}>
                {brand} <X size={14} className="shrink-0" aria-hidden="true" />
              </button>
            ))}
            <button type="button" className="min-h-8 rounded-md px-2 text-sm font-semibold text-ink hover:underline" onClick={clearFilters}>
              Xóa bộ lọc
            </button>
          </div>
        </div>
      )}

      <div className={CATALOG_COLUMNS}>
        <aside
          id="catalog-filters"
          aria-label="Lọc sản phẩm"
          className={`min-w-0 lg:sticky lg:top-[var(--store-header-clearance)] lg:block lg:max-h-[calc(100dvh-var(--store-header-clearance)-1rem)] lg:overflow-y-auto ${filtersOpen ? '' : 'hidden'}`}
        >
          <div className="space-y-3">
            {brands.length > 0 && (
              <FilterGroup label="Nhãn hàng">
                {brands.map((brand) => (
                  <FilterOption key={brand} type="checkbox" label={brand} checked={brandValues.includes(brand)} onChange={(event) => {
                    update({ brand: event.target.checked ? [...brandValues, brand] : brandValues.filter((value) => value !== brand) })
                  }} />
                ))}
              </FilterGroup>
            )}
            <FilterGroup label="Khoảng giá">
              {PRICES.map(({ minPrice, maxPrice, label }) => (
                <FilterOption
                  key={label}
                  label={label}
                  name="catalog-price"
                  checked={activePrice?.label === label}
                  onChange={() => update({ minPrice, maxPrice })}
                />
              ))}
            </FilterGroup>
            <FilterGroup label="Tình trạng hàng">
              <FilterOption type="checkbox" label="Chỉ hiện sản phẩm còn hàng" checked={inStock} onChange={(event) => update({ inStock: event.target.checked ? 'true' : '' })} />
            </FilterGroup>
          </div>
        </aside>

        <section className="min-w-0" aria-label="Danh sách sản phẩm" aria-busy={loading}>
          {loading ? (
            <ProductGridSkeleton count={PAGE_SIZE} className={GRID} />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : items.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={PackageSearch}
                title="Không tìm thấy sản phẩm"
                description={onSale && !activeFilterCount && !q ? 'Hiện chưa có sản phẩm giảm giá phù hợp.' : 'Thử đổi từ khóa hoặc điều chỉnh bộ lọc.'}
                action={activeFilterCount > 0 ? (
                  <button type="button" className="btn-primary" onClick={clearFilters}>Xóa bộ lọc</button>
                ) : q ? (
                  <button type="button" className="btn-primary" onClick={() => update({ q: '' })}>Bỏ từ khóa</button>
                ) : (
                  <Link to={productType && categoryId ? `/products?categoryId=${categoryId}` : '/products'} className="btn-primary">{productType && categoryId ? 'Xem cả danh mục' : 'Xem tất cả sản phẩm'}</Link>
                )}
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
