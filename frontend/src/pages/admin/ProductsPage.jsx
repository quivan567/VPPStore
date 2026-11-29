import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Boxes,
  Download,
  Eye,
  EyeOff,
  Package,
  PackageX,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import ProductImage from '../../components/ProductImage'
import {
  ActiveBadge,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  useDebounce,
} from '../../components/ui'
import { formatDateTime, formatMoney } from '../../utils/format'
import { LOW_STOCK_THRESHOLD, productSku, stockLevel, STOCK_LABEL } from '../../utils/product'

function StatCard({ icon: Icon, label, value, tone }) {
  const tones = {
    navy: 'bg-[#172B4D]/10 text-[#172B4D]',
    green: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    red: 'bg-red-100 text-red-600',
  }
  return (
    <div className="card flex items-start gap-4 p-4 sm:p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={22} />
      </span>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-bold tabular-nums text-[#172B4D]">{value ?? '—'}</p>
      </div>
    </div>
  )
}

function StockBadge({ quantity }) {
  const level = stockLevel(quantity)
  const s = STOCK_LABEL[level]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.badge}`}>{s.label}</span>
}

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-lg bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-slate-100" />
            <div className="h-3 w-1/4 rounded bg-slate-50" />
          </div>
          <div className="h-3 w-16 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  )
}

export default function ProductsPage() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState('')
  const [stock, setStock] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [selected, setSelected] = useState(() => new Set())
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const q = useDebounce(search)
  const cats = useAsync(() => adminApi.categories(), [])
  const stats = useAsync(() => adminApi.productStats(), [])
  const { data, loading, error, reload } = useAsync(
    () =>
      adminApi.products({
        q,
        categoryId: categoryId || undefined,
        status: status === '' ? undefined : status,
        stock: stock || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        sort,
        page,
        size,
      }),
    [q, categoryId, status, stock, minPrice, maxPrice, sort, page, size],
  )

  useEffect(() => setPage(0), [q, categoryId, status, stock, minPrice, maxPrice, sort, size])
  useEffect(() => setSelected(new Set()), [data])

  const items = data?.content ?? []
  const allIds = items.map((p) => p.id)
  const allSelected = allIds.length > 0 && allIds.every((id) => selected.has(id))

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(allIds))
  const toggleOne = (id) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const clearFilters = () => {
    setSearch('')
    setCategoryId('')
    setStatus('')
    setStock('')
    setMinPrice('')
    setMaxPrice('')
    setSort('newest')
  }

  const toggleStatus = async (p) => {
    try {
      await adminApi.setProductStatus(p.id, !p.status)
      toast.success(p.status ? 'Đã chuyển sang Ngừng kinh doanh' : 'Đã chuyển sang Đang kinh doanh')
      reload()
      stats.reload()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const confirmDelete = async () => {
    setDeleteBusy(true)
    try {
      await adminApi.deleteProduct(deleting.id)
      toast.success('Đã xóa sản phẩm')
      setDeleting(null)
      reload()
      stats.reload()
    } catch (e) {
      toast.error(errorMessage(e), { duration: 5000 })
      setDeleting(null)
    } finally {
      setDeleteBusy(false)
    }
  }

  const exportCsv = () => {
    if (!items.length) {
      toast.error('Không có dữ liệu để xuất')
      return
    }
    const rows = [
      ['SKU', 'Tên', 'Danh mục', 'Giá bán', 'Tồn kho', 'Trạng thái', 'Cập nhật'],
      ...items.map((p) => [
        productSku(p.id),
        p.name,
        p.categoryName,
        p.price,
        p.quantity,
        p.status ? 'Đang kinh doanh' : 'Ngừng kinh doanh',
        p.updatedAt ?? '',
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `san-pham-trang-${(data?.page ?? 0) + 1}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Đã xuất CSV trang hiện tại')
  }

  const s = stats.data

  return (
    <div>
      <nav className="mb-2 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/admin" className="hover:text-ink hover:underline">
          Trang chủ
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-slate-700">Quản lý sản phẩm</span>
      </nav>

      <PageHeader
        title="Quản lý sản phẩm"
        subtitle="Theo dõi tồn kho, giá bán và trạng thái kinh doanh"
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={exportCsv} disabled={!items.length}>
              <Download size={16} /> Xuất danh sách
            </button>
            <Link to="/admin/products/new" className="btn-primary">
              <Plus size={17} /> Thêm sản phẩm
            </Link>
          </div>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Boxes} label="Tổng sản phẩm" value={s?.totalProducts} tone="navy" />
        <StatCard icon={Package} label="Đang kinh doanh" value={s?.activeProducts} tone="green" />
        <StatCard icon={AlertTriangle} label="Sắp hết hàng" value={s?.lowStockProducts} tone="amber" />
        <StatCard icon={PackageX} label="Hết hàng" value={s?.outOfStockProducts} tone="red" />
      </div>

      <div className="card mb-4 space-y-3 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px_180px]">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Tìm theo tên hoặc SKU (SP-12)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Tìm sản phẩm"
            />
          </div>
          <select className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Danh mục">
            <option value="">Tất cả danh mục</option>
            {(cats.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái kinh doanh">
            <option value="">Mọi trạng thái</option>
            <option value="true">Đang kinh doanh</option>
            <option value="false">Ngừng kinh doanh</option>
          </select>
          <select className="input" value={stock} onChange={(e) => setStock(e.target.value)} aria-label="Tồn kho">
            <option value="">Mọi tồn kho</option>
            <option value="IN_STOCK">Còn hàng (&gt;{LOW_STOCK_THRESHOLD})</option>
            <option value="LOW">Sắp hết (1–{LOW_STOCK_THRESHOLD})</option>
            <option value="OUT">Hết hàng</option>
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label" htmlFor="min-price">
              Giá từ
            </label>
            <input id="min-price" type="number" min="0" className="input" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="0" />
          </div>
          <div>
            <label className="label" htmlFor="max-price">
              Giá đến
            </label>
            <input id="max-price" type="number" min="0" className="input" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="—" />
          </div>
          <div>
            <label className="label" htmlFor="sort-products">
              Sắp xếp
            </label>
            <select id="sort-products" className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
              <option value="price_asc">Giá thấp → cao</option>
              <option value="price_desc">Giá cao → thấp</option>
              <option value="name">Tên A → Z</option>
              <option value="stock_asc">Tồn kho thấp → cao</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="page-size">
              Số dòng/trang
            </label>
            <select id="page-size" className="input" value={size} onChange={(e) => setSize(Number(e.target.value))}>
              {[10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" className="btn-ghost w-full text-slate-500" onClick={clearFilters}>
              Xóa bộ lọc
            </button>
          </div>
        </div>
      </div>

      {/* Desktop table */}
      <div className="card hidden overflow-hidden md:block">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="Không có sản phẩm nào"
            description="Thử đổi bộ lọc hoặc thêm sản phẩm mới."
            action={
              <Link to="/admin/products/new" className="btn-primary btn-sm">
                <Plus size={15} /> Thêm sản phẩm
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">
              <thead className="border-b border-slate-200 bg-slate-50/80">
                <tr>
                  <th className="th w-12">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Chọn tất cả"
                      className="h-4 w-4 rounded border-slate-300 text-ink"
                    />
                  </th>
                  <th className="th">Sản phẩm</th>
                  <th className="th">SKU</th>
                  <th className="th">Danh mục</th>
                  <th className="th text-right">Giá bán</th>
                  <th className="th text-right">Tồn kho</th>
                  <th className="th">Kinh doanh</th>
                  <th className="th">Tồn kho</th>
                  <th className="th">Cập nhật</th>
                  <th className="th text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((p) => (
                  <tr key={p.id} className={`hover:bg-slate-50/80 ${selected.has(p.id) ? 'bg-blue-50/40' : ''}`}>
                    <td className="td">
                      <input
                        type="checkbox"
                        checked={selected.has(p.id)}
                        onChange={() => toggleOne(p.id)}
                        aria-label={`Chọn ${p.name}`}
                        className="h-4 w-4 rounded border-slate-300 text-ink"
                      />
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <ProductImage product={p} className="h-12 w-12 shrink-0 rounded-xl" emojiSize="text-xl" />
                        <Link to={`/admin/products/${p.id}`} className="line-clamp-2 max-w-[240px] font-medium text-slate-800 hover:text-[#2563EB] hover:underline">
                          {p.name}
                        </Link>
                      </div>
                    </td>
                    <td className="td font-mono text-xs text-slate-500">{productSku(p.id)}</td>
                    <td className="td text-slate-600">{p.categoryName}</td>
                    <td className="td text-right font-semibold tabular-nums">{formatMoney(p.price)}</td>
                    <td className={`td text-right font-semibold tabular-nums ${STOCK_LABEL[stockLevel(p.quantity)].text}`}>{p.quantity}</td>
                    <td className="td">
                      <ActiveBadge active={p.status} on="Đang kinh doanh" off="Ngừng kinh doanh" />
                    </td>
                    <td className="td">
                      <StockBadge quantity={p.quantity} />
                    </td>
                    <td className="td whitespace-nowrap text-xs text-slate-500">{formatDateTime(p.updatedAt)}</td>
                    <td className="td">
                      <div className="flex justify-end gap-0.5">
                        <Link to={`/admin/products/${p.id}`} className="btn-ghost btn-sm" title="Chi tiết" aria-label="Chi tiết">
                          <Eye size={16} />
                        </Link>
                        <Link to={`/admin/products/${p.id}/edit`} className="btn-ghost btn-sm" title="Sửa" aria-label="Sửa">
                          <Pencil size={16} />
                        </Link>
                        <button type="button" className="btn-ghost btn-sm" onClick={() => toggleStatus(p)} title="Đổi trạng thái" aria-label="Đổi trạng thái">
                          {p.status ? <EyeOff size={16} /> : <Eye size={16} className="text-emerald-600" />}
                        </button>
                        <button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => setDeleting(p)} title="Xóa" aria-label="Xóa">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <div className="card">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : items.length === 0 ? (
          <div className="card">
            <EmptyState icon={Boxes} title="Không có sản phẩm nào" description="Thử đổi bộ lọc hoặc thêm sản phẩm mới." />
          </div>
        ) : (
          items.map((p) => (
            <article key={p.id} className="card p-4">
              <div className="flex gap-3">
                <ProductImage product={p} className="h-16 w-16 shrink-0 rounded-xl" emojiSize="text-2xl" />
                <div className="min-w-0 flex-1">
                  <Link to={`/admin/products/${p.id}`} className="line-clamp-2 font-semibold text-slate-800 hover:text-[#2563EB]">
                    {p.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {productSku(p.id)} · {p.categoryName}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{formatMoney(p.price)}</span>
                    <StockBadge quantity={p.quantity} />
                    <ActiveBadge active={p.status} on="Đang KD" off="Ngừng KD" />
                  </div>
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-1 border-t border-slate-100 pt-3">
                <Link to={`/admin/products/${p.id}`} className="btn-ghost btn-sm">
                  <Eye size={15} /> Xem
                </Link>
                <Link to={`/admin/products/${p.id}/edit`} className="btn-ghost btn-sm">
                  <Pencil size={15} /> Sửa
                </Link>
                <button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => setDeleting(p)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
        <p>{data ? `Hiển thị ${items.length} / ${data.totalElements} sản phẩm` : ''}</p>
        <Pagination page={data?.page ?? 0} totalPages={data?.totalPages ?? 0} onChange={setPage} />
      </div>

      <ConfirmDialog
        open={!!deleting}
        title="Xóa sản phẩm"
        message={`Xóa "${deleting?.name}"? Chỉ xóa được khi chưa có trong đơn hàng — nếu không hãy chọn Ngừng kinh doanh.`}
        confirmText="Xóa"
        danger
        loading={deleteBusy}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
