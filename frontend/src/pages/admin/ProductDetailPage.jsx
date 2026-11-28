import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Package,
  Pencil,
  Trash2,
  Warehouse,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import ProductImage from '../../components/ProductImage'
import {
  ActiveBadge,
  ConfirmDialog,
  ErrorState,
  Field,
  PageHeader,
  Spinner,
} from '../../components/ui'
import { formatDateTime, formatMoney } from '../../utils/format'
import { LOW_STOCK_THRESHOLD, productSku, stockLevel, STOCK_LABEL } from '../../utils/product'

export default function AdminProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: product, loading, error, reload, setData } = useAsync(() => adminApi.product(id), [id])
  const [deleting, setDeleting] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [adjustType, setAdjustType] = useState('INCREASE')
  const [adjustQty, setAdjustQty] = useState('1')
  const [adjustReason, setAdjustReason] = useState('')
  const [adjustBusy, setAdjustBusy] = useState(false)

  if (loading) return <Spinner className="py-24" label="Đang tải chi tiết sản phẩm..." />
  if (error || !product) return <ErrorState message={error ?? 'Không tìm thấy sản phẩm'} onRetry={reload} />

  const level = stockLevel(product.quantity)
  const stockMeta = STOCK_LABEL[level]

  const toggleStatus = async () => {
    setBusy(true)
    try {
      const updated = await adminApi.setProductStatus(product.id, !product.status)
      setData(updated)
      toast.success(product.status ? 'Đã ngừng kinh doanh' : 'Đã mở bán lại')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    setDeleteBusy(true)
    try {
      await adminApi.deleteProduct(product.id)
      toast.success('Đã xóa sản phẩm')
      navigate('/admin/products')
    } catch (e) {
      toast.error(errorMessage(e), { duration: 5000 })
      setDeleting(false)
    } finally {
      setDeleteBusy(false)
    }
  }

  const adjustStock = async (e) => {
    e.preventDefault()
    const qty = Number(adjustQty)
    if (!Number.isInteger(qty) || qty < 1) {
      toast.error('Số lượng điều chỉnh phải là số nguyên ≥ 1')
      return
    }
    setAdjustBusy(true)
    try {
      const updated = await adminApi.adjustProductStock(product.id, {
        type: adjustType,
        quantity: qty,
        reason: adjustReason.trim() || undefined,
      })
      setData(updated)
      setAdjustQty('1')
      setAdjustReason('')
      toast.success('Đã cập nhật tồn kho')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setAdjustBusy(false)
    }
  }

  return (
    <div>
      <nav className="mb-2 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/admin" className="hover:text-ink hover:underline">
          Trang chủ
        </Link>
        <span className="mx-1.5">/</span>
        <Link to="/admin/products" className="hover:text-ink hover:underline">
          Quản lý sản phẩm
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-slate-700">{productSku(product.id)}</span>
      </nav>

      <Link to="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink hover:underline">
        <ArrowLeft size={16} /> Quay lại danh sách
      </Link>

      <PageHeader
        title={product.name}
        subtitle={`${productSku(product.id)} · ${product.categoryName}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`/admin/products/${product.id}/edit`} className="btn-primary">
              <Pencil size={16} /> Chỉnh sửa sản phẩm
            </Link>
            <button type="button" className="btn-secondary" onClick={toggleStatus} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" size={16} /> : product.status ? <EyeOff size={16} /> : <Eye size={16} />}
              {product.status ? 'Ngừng kinh doanh' : 'Mở bán'}
            </button>
            <button type="button" className="btn-secondary text-red-600" onClick={() => setDeleting(true)}>
              <Trash2 size={16} /> Xóa
            </button>
          </div>
        }
      />

      {(level === 'low' || level === 'out') && (
        <div
          className={`mb-4 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
            level === 'out' ? 'border-red-100 bg-red-50 text-red-800' : 'border-amber-100 bg-amber-50 text-amber-900'
          }`}
        >
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>
            {level === 'out'
              ? 'Sản phẩm đã hết hàng. Khách không thể đặt mua cho đến khi nhập thêm tồn kho.'
              : `Tồn kho thấp (≤ ${LOW_STOCK_THRESHOLD}). Nên nhập thêm hàng sớm.`}
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <section className="card overflow-hidden p-4">
          <ProductImage product={product} className="aspect-square w-full rounded-xl" emojiSize="text-7xl" />
          <p className="mt-3 text-center text-xs text-slate-500">Ảnh sản phẩm chính</p>
        </section>

        <div className="space-y-4">
          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Giá bán</p>
                <p className="mt-1 text-3xl font-extrabold text-red-600">{formatMoney(product.price)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ActiveBadge active={product.status} on="Đang kinh doanh" off="Ngừng kinh doanh" />
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${stockMeta.badge}`}>
                  {stockMeta.label}
                </span>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <dt className="text-xs text-slate-500">SKU</dt>
                <dd className="font-mono text-sm font-semibold text-slate-800">{productSku(product.id)}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <dt className="text-xs text-slate-500">Danh mục</dt>
                <dd className="text-sm font-semibold text-slate-800">{product.categoryName}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <dt className="text-xs text-slate-500">Ngày tạo</dt>
                <dd className="text-sm font-medium text-slate-800">{formatDateTime(product.createdAt) || '—'}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <dt className="text-xs text-slate-500">Cập nhật lần cuối</dt>
                <dd className="text-sm font-medium text-slate-800">{formatDateTime(product.updatedAt) || '—'}</dd>
              </div>
            </dl>

            <div className="mt-5">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Mô tả sản phẩm</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{product.description || 'Chưa có mô tả.'}</p>
            </div>
          </section>

          <section className="card p-5">
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#172B4D]/10 text-[#172B4D]">
                <Warehouse size={18} />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#172B4D]">Thông tin tồn kho</h2>
                <p className="text-xs text-slate-500">Ngưỡng cảnh báo: ≤ {LOW_STOCK_THRESHOLD} sản phẩm</p>
              </div>
            </div>

            <div className="mb-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-center">
                <Package size={18} className="mx-auto text-slate-400" />
                <p className="mt-1 text-xs text-slate-500">Tồn hiện tại</p>
                <p className={`text-2xl font-bold tabular-nums ${stockMeta.text}`}>{product.quantity}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-center sm:col-span-2">
                <p className="text-xs text-slate-500">Trạng thái tồn</p>
                <p className="mt-2 text-lg font-semibold text-slate-800">{stockMeta.label}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {level === 'in' && 'Đủ hàng để bán'}
                  {level === 'low' && 'Nên nhập thêm sớm'}
                  {level === 'out' && 'Cần nhập hàng ngay'}
                </p>
              </div>
            </div>

            <form onSubmit={adjustStock} className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-800">Điều chỉnh tồn kho</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Loại điều chỉnh">
                  <select className="input" value={adjustType} onChange={(e) => setAdjustType(e.target.value)}>
                    <option value="INCREASE">Nhập thêm (+)</option>
                    <option value="DECREASE">Xuất / giảm (−)</option>
                  </select>
                </Field>
                <Field label="Số lượng">
                  <input type="number" min="1" className="input" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} />
                </Field>
              </div>
              <Field label="Lý do (tuỳ chọn)" hint="Chỉ lưu trên phiên làm việc hiện tại — hệ thống chưa có lịch sử điều chỉnh riêng">
                <input className="input" value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="VD: Nhập hàng nhà cung cấp Thiên Long" maxLength={500} />
              </Field>
              <button type="submit" className="btn-primary mt-3" disabled={adjustBusy}>
                {adjustBusy && <Loader2 className="animate-spin" size={16} />} Xác nhận điều chỉnh
              </button>
            </form>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={deleting}
        title="Xóa sản phẩm"
        message={`Xóa "${product.name}"? Chỉ xóa được khi chưa nằm trong đơn hàng nào.`}
        confirmText="Xóa"
        danger
        loading={deleteBusy}
        onClose={() => setDeleting(false)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
