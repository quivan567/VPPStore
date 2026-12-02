import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, ShoppingCart, Trash2 } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import ProductImage from '../../components/ProductImage'
import { ConfirmDialog, EmptyState, ErrorState, PageHeader, QuantityInput, Spinner } from '../../components/ui'
import { formatMoney } from '../../utils/format'

export default function CartPage() {
  const { cart, loading, loadError, refresh, busy, pending, updateQuantity, removeItem, clearCart } = useCart()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [confirmClear, setConfirmClear] = useState(false)
  const clearing = pending?.type === 'clear'

  if (loading) return <Spinner className="py-24" label="Đang tải giỏ hàng..." />
  if (loadError) return <ErrorState message={loadError} onRetry={() => refresh()} />

  if (cart.items.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={ShoppingCart}
          title={isAuthenticated ? 'Giỏ hàng của bạn đang trống' : 'Đăng nhập để xem giỏ hàng'}
          description={
            isAuthenticated
              ? 'Hãy chọn thêm sản phẩm yêu thích để bắt đầu mua sắm.'
              : 'Giỏ hàng được lưu theo tài khoản. Đăng nhập hoặc tạo tài khoản để lưu và xem lại sản phẩm.'
          }
          action={
            isAuthenticated ? (
              <Link to="/products" className="btn-primary">
                Tiếp tục mua sắm
              </Link>
            ) : (
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/login" className="btn-primary">Đăng nhập</Link>
                <Link to="/register" className="btn-secondary">Tạo tài khoản</Link>
              </div>
            )
          }
        />
      </div>
    )
  }

  const goCheckout = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' }, message: 'Vui lòng đăng nhập để thanh toán' } })
    } else {
      navigate('/checkout')
    }
  }

  return (
    <div>
      <PageHeader
        title="Giỏ hàng"
        subtitle={`${cart.totalQuantity} sản phẩm`}
        actions={
          <button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => setConfirmClear(true)} disabled={busy}>
            <Trash2 size={15} /> Xóa tất cả
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="card h-fit divide-y divide-slate-100">
          {cart.items.map((item) => (
            <div key={item.productId} className="flex gap-3 p-4 sm:gap-4">
              <Link to={`/products/${item.productId}`} className="shrink-0">
                <ProductImage product={item} className="h-20 w-20 rounded-lg sm:h-24 sm:w-24" emojiSize="text-3xl" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/products/${item.productId}`} className="line-clamp-2 text-sm font-medium text-slate-800 hover:text-ink hover:underline">
                    {item.name}
                  </Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removeItem(item.productId)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`${pending?.type === 'remove' && pending.productId === item.productId ? 'Đang xóa' : 'Xóa'} ${item.name} khỏi giỏ hàng`}
                  >
                    {pending?.type === 'remove' && pending.productId === item.productId
                      ? <Loader2 size={17} className="motion-safe:animate-spin" aria-hidden="true" />
                      : <Trash2 size={17} aria-hidden="true" />}
                  </button>
                </div>
                {pending?.type === 'update' && pending.productId === item.productId && (
                  <p role="status" className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                    <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> Đang cập nhật số lượng…
                  </p>
                )}
                <p className="text-sm text-slate-500">Đơn giá: {formatMoney(item.unitPrice)}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                  <QuantityInput
                    value={item.quantity}
                    min={1}
                    max={Math.max(item.stock, 1)}
                    disabled={busy}
                    onChange={(q) => q !== item.quantity && updateQuantity(item.productId, q)}
                  />
                  <span className="text-base font-bold text-red-600">{formatMoney(item.subtotal)}</span>
                </div>
                {item.quantity >= item.stock && <p className="text-xs text-amber-600">Đã đạt số lượng tối đa trong kho ({item.stock})</p>}
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:sticky lg:top-[var(--store-header-clearance)] lg:self-start">
          <div className="card p-5">
            <h2 className="mb-4 text-base font-semibold text-slate-800">Tóm tắt đơn hàng</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Số sản phẩm</dt>
                <dd className="font-medium">{cart.totalQuantity}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Phí vận chuyển</dt>
                <dd className="font-medium">Thanh toán khi nhận</dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <dt className="font-semibold text-slate-800">Tổng tiền</dt>
                <dd className="text-xl font-extrabold text-red-600">{formatMoney(cart.totalAmount)}</dd>
              </div>
            </dl>
            <button type="button" className="btn-primary mt-5 w-full py-3" onClick={goCheckout} disabled={busy}>
              Tiến hành thanh toán
            </button>
            <Link to="/products" className="btn-secondary mt-2 w-full">
              Tiếp tục mua sắm
            </Link>
            {!isAuthenticated && <p className="mt-3 text-center text-xs text-slate-500">Bạn cần đăng nhập để đặt hàng.</p>}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Xóa toàn bộ giỏ hàng"
        message="Bạn có chắc muốn xóa tất cả sản phẩm khỏi giỏ hàng?"
        confirmText={clearing ? 'Đang xóa…' : 'Xóa tất cả'}
        danger
        loading={clearing}
        onClose={() => !clearing && setConfirmClear(false)}
        onConfirm={async () => {
          if (await clearCart()) setConfirmClear(false)
        }}
      />
    </div>
  )
}
