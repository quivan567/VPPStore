import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PackageSearch, X } from 'lucide-react'
import { catalogApi } from '../../api'
import { useAsync } from '../../components/useAsync'
import ProductCard from '../../components/ProductCard'
import { EmptyState, ErrorState, Pagination } from '../../components/ui'
import { trackEvent } from '../../utils/tracking'

const PAGE_SIZE = 12
const SORTS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá tăng dần' },
  { value: 'price_desc', label: 'Giá giảm dần' },
  { value: 'name', label: 'Tên A → Z' },
]

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="card animate-pulse overflow-hidden">
          <div className="aspect-square bg-slate-200" />
          <div className="space-y-2 p-3">
            <div className="h-3 w-1/3 rounded bg-slate-200" />
            <div className="h-4 w-full rounded bg-slate-200" />
            <div className="h-4 w-1/2 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function ProductListPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const categoryId = params.get('categoryId') ?? ''
  const sort = params.get('sort') ?? 'newest'
  const page = Number(params.get('page') ?? 0)

  const cats = useAsync(() => catalogApi.categories(), [])
  const { data, loading, error, reload } = useAsync(
    () => catalogApi.products({ q, categoryId: categoryId || undefined, sort, page, size: PAGE_SIZE }),
    [q, categoryId, sort, page],
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [page, categoryId, q])

  useEffect(() => {
    if (q) trackEvent('search_results', { term: q })
  }, [q])

  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, String(v))))
    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  const activeCat = (cats.data ?? []).find((c) => String(c.id) === categoryId)
  const items = data?.content ?? []

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="lg:sticky lg:top-36 lg:self-start">
        <div className="card p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Loại sản phẩm</h2>
          <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
            <button
              type="button"
              onClick={() => update({ categoryId: '' })}
              className={`rounded-lg px-3 py-2 text-left text-sm font-medium transition ${!categoryId ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
            >
              Tất cả
            </button>
            {(cats.data ?? []).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => update({ categoryId: c.id })}
                className={`rounded-lg px-3 py-2 text-left text-sm font-medium transition ${String(c.id) === categoryId ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-800">{activeCat ? activeCat.name : 'Tất cả sản phẩm'}</h1>
            <p className="text-sm text-slate-500">
              {loading ? 'Đang tải...' : `${data?.totalElements ?? 0} sản phẩm`}
              {q && (
                <>
                  {' '}
                  cho từ khóa <strong>"{q}"</strong>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {q && (
              <button type="button" onClick={() => update({ q: '' })} className="btn-secondary btn-sm">
                <X size={14} /> Xóa tìm kiếm
              </button>
            )}
            <label className="flex items-center gap-2 text-sm text-slate-600">
              Sắp xếp
              <select className="input w-auto py-1.5" value={sort} onChange={(e) => update({ sort: e.target.value })}>
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <Skeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={PackageSearch}
              title="Không tìm thấy sản phẩm"
              description="Hãy thử từ khóa khác hoặc chọn loại sản phẩm khác."
              action={
                <button type="button" className="btn-primary" onClick={() => setParams({})}>
                  Xem tất cả sản phẩm
                </button>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={(p) => update({ page: p })} />
      </section>
    </div>
  )
}
