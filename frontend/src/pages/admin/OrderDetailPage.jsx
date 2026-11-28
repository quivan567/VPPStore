import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Loader2, Pencil, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import OrderTracker from '../../components/OrderTracker'
import { ConfirmDialog, ErrorState, OrderStatusBadge, PageHeader, PaymentBadge, QuantityInput, Spinner } from '../../components/ui'
import { ORDER_STATUS, ORDER_TRANSITIONS, PAYMENT_METHOD } from '../../utils/constants'
import { formatDateTime, formatMoney } from '../../utils/format'

export default function AdminOrderDetailPage() {
  const { id } = useParams()
  const { data: order, loading, error, reload, setData } = useAsync(() => adminApi.order(id), [id])
  const [nextStatus, setNextStatus] = useState('')
  const [pending, setPending] = useState(null) // trang thai dang cho xac nhan
  const [busy, setBusy] = useState(false)
  const [editItem, setEditItem] = useState(null) // { id, quantity }

  if (loading) return <Spinner className="py-24" />
  if (error || !order) return <ErrorState message={error ?? 'Không tìm thấy đơn hàng'} onRetry={reload} />

  // Don online chua thanh toan: chi cho huy (backend cung chan)
  const awaitingOnlinePayment = order.paymentMethod !== 'COD' && order.paymentStatus !== 'PAID'
  const transitions = (ORDER_TRANSITIONS[order.orderStatus] ?? []).filter(
    (s) => !awaitingOnlinePayment || s === 'CANCELLED',
  )
  // Don online: so tien da gui sang VNPay -> khong cho sua so luong (backend cung chan)
  const canEditItems = ['PENDING', 'CONFIRMED'].includes(order.orderStatus) && order.paymentMethod === 'COD' && order.paymentStatus !== 'PAID'

  const applyStatus = async () => {
    setBusy(true)
    try {
      const updated = await adminApi.setOrderStatus(order.id, pending)
      setData(updated)
      setNextStatus('')
      toast.success(`Đã cập nhật trạng thái: ${ORDER_STATUS[pending].label}`)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  const saveItem = async () => {
    setBusy(true)
    try {
      const updated = await adminApi.updateOrderItem(order.id, editItem.id, editItem.quantity)
      setData(updated)
      setEditItem(null)
      toast.success('Đã cập nhật số lượng và tổng tiền đơn hàng')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Link to="/admin/orders" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink hover:underline">
        <ArrowLeft size={16} /> Quay lại danh sách đơn hàng
      </Link>
      <PageHeader
        title={`Đơn hàng ${order.orderCode}`}
        subtitle={`Đặt lúc ${formatDateTime(order.orderDate)}`}
        actions={
          <>
            <OrderStatusBadge status={order.orderStatus} />
            <PaymentBadge status={order.paymentStatus} />
          </>
        }
      />

      <div className="card p-5">
        <OrderTracker status={order.orderStatus} />
        <div className="mt-6 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
          <div>
            <label className="label" htmlFor="next-status">Cập nhật trạng thái đơn hàng</label>
            <select id="next-status" className="input min-w-[220px]" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} disabled={transitions.length === 0}>
              <option value="">{transitions.length === 0 ? 'Đơn hàng đã kết thúc' : '-- Chọn trạng thái mới --'}</option>
              {transitions.map((s) => (
                <option key={s} value={s}>{ORDER_STATUS[s].label}</option>
              ))}
            </select>
          </div>
          <button type="button" className="btn-primary" disabled={!nextStatus || busy} onClick={() => setPending(nextStatus)}>
            Cập nhật
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Người đặt hàng</h2>
          <p className="text-sm font-medium text-slate-800">{order.customerName}</p>
          <p className="text-sm text-slate-600">{order.customerEmail}</p>
        </div>
        <div className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Thông tin giao hàng</h2>
          <p className="text-sm font-medium text-slate-800">{order.recipientName} - {order.phone}</p>
          <p className="text-sm text-slate-600">{order.shippingAddress}</p>
          {order.note && <p className="mt-2 text-sm italic text-slate-500">Ghi chú: {order.note}</p>}
          <p className="mt-2 text-sm text-slate-600">Thanh toán: {PAYMENT_METHOD[order.paymentMethod] ?? order.paymentMethod}</p>
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h2 className="text-base font-semibold text-slate-800">Sản phẩm trong đơn</h2>
          {!canEditItems && <span className="text-xs text-slate-500">Chỉ sửa được số lượng đơn COD đang chờ xác nhận / đã xác nhận</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Sản phẩm</th>
                <th className="th text-right">Đơn giá</th>
                <th className="th text-center">Số lượng</th>
                <th className="th text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((i) => {
                const editing = editItem?.id === i.id
                return (
                  <tr key={i.id}>
                    <td className="td font-medium text-slate-800">{i.productName}</td>
                    <td className="td text-right">{formatMoney(i.unitPrice)}</td>
                    <td className="td">
                      <div className="flex items-center justify-center gap-2">
                        {editing ? (
                          <>
                            <QuantityInput value={editItem.quantity} min={1} max={999} onChange={(q) => setEditItem({ id: i.id, quantity: q })} disabled={busy} />
                            <button type="button" className="btn-primary btn-sm" onClick={saveItem} disabled={busy} aria-label="Lưu số lượng">
                              {busy ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
                            </button>
                            <button type="button" className="btn-secondary btn-sm" onClick={() => setEditItem(null)} disabled={busy} aria-label="Hủy sửa"><X size={14} /></button>
                          </>
                        ) : (
                          <>
                            <span className="min-w-8 text-center font-medium">{i.quantity}</span>
                            {canEditItems && (
                              <button type="button" className="btn-ghost btn-sm" onClick={() => setEditItem({ id: i.id, quantity: i.quantity })} aria-label={`Sửa số lượng ${i.productName}`}>
                                <Pencil size={14} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                    <td className="td text-right font-medium">{formatMoney(i.subtotal)}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50">
                <td colSpan={3} className="td text-right font-semibold">Tổng tiền đơn hàng</td>
                <td className="td text-right text-lg font-extrabold text-red-600">{formatMoney(order.totalAmount)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={!!pending}
        title="Xác nhận cập nhật trạng thái"
        message={
          pending === 'CANCELLED'
            ? order.paymentStatus === 'PAID' && order.paymentMethod !== 'COD'
              ? 'Đơn đã thanh toán qua VNPay: hủy đơn sẽ hoàn kho nhưng bạn cần hoàn tiền cho khách thủ công. Bạn có chắc chắn?'
              : 'Hủy đơn hàng sẽ hoàn lại số lượng sản phẩm vào kho. Bạn có chắc chắn?'
            : pending === 'COMPLETED'
              ? order.paymentMethod === 'COD'
                ? 'Đơn hàng sẽ được đánh dấu hoàn thành và đã thanh toán (COD). Bạn có chắc chắn?'
                : 'Đơn hàng sẽ được đánh dấu hoàn thành. Bạn có chắc chắn?'
              : `Chuyển đơn hàng sang trạng thái "${ORDER_STATUS[pending]?.label}"?`
        }
        danger={pending === 'CANCELLED'}
        loading={busy}
        onClose={() => setPending(null)}
        onConfirm={applyStatus}
      />
    </div>
  )
}
