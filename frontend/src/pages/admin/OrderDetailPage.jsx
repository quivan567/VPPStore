import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  Check,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  NotebookPen,
  Pencil,
  Phone,
  User,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi } from '../../api'
import { errorMessage } from '../../api/client'
import { useAsync } from '../../components/useAsync'
import OrderTimeline from '../../components/OrderTimeline'
import ProductImage from '../../components/ProductImage'
import {
  ConfirmDialog,
  ErrorState,
  OrderStatusBadge,
  PageHeader,
  PaymentBadge,
  QuantityInput,
  Spinner,
} from '../../components/ui'
import { ORDER_STATUS, PAYMENT_METHOD, availableOrderTransitions } from '../../utils/constants'
import { isPaidVnpayOrder } from '../../utils/customerOrder'
import { formatDateTime, formatMoney } from '../../utils/format'
import { useAdminOrderRefresh } from './useAdminOrderRefresh'

function avatarLetter(name) {
  return (name || '?').trim().charAt(0).toUpperCase()
}

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3 py-2">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <div className="text-sm font-medium text-slate-800">{children}</div>
      </div>
    </div>
  )
}

export default function AdminOrderDetailPage() {
  const { id } = useParams()
  const { data: order, loading, error, reload, setData } = useAsync(() => adminApi.order(id), [id])
  const [nextStatus, setNextStatus] = useState('')
  const [internalNote, setInternalNote] = useState('')
  const [customerMessage, setCustomerMessage] = useState('')
  const [notifyCustomer, setNotifyCustomer] = useState(false)
  const [pending, setPending] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editItem, setEditItem] = useState(null)
  useAdminOrderRefresh(reload, !pending && !busy && !editItem)

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-10 w-72 animate-pulse rounded bg-slate-200" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="card h-64 animate-pulse bg-slate-50 lg:col-span-2" />
          <div className="card h-64 animate-pulse bg-slate-50" />
        </div>
        <Spinner className="py-8" label="Đang tải chi tiết đơn hàng..." />
      </div>
    )
  }

  if (error || !order) return <ErrorState message={error ?? 'Không tìm thấy đơn hàng'} onRetry={reload} />

  // Don online chua thanh toan: chi cho huy (backend cung chan)
  const awaitingOnlinePayment = order.paymentMethod !== 'COD' && order.paymentStatus !== 'PAID'
  const transitions = availableOrderTransitions(order)
  const canApprove = transitions.includes('CONFIRMED')
  const awaitingPayment = order.orderStatus === 'PENDING' && awaitingOnlinePayment
  // Don online: so tien da gui sang VNPay -> khong cho sua so luong (backend cung chan)
  const canEditItems = ['PENDING', 'CONFIRMED'].includes(order.orderStatus) && order.paymentMethod === 'COD' && order.paymentStatus !== 'PAID'
  const history = order.statusHistory ?? []
  const customerName = order.customerName || order.recipientName

  const requestStatusUpdate = () => {
    if (!transitions.includes(nextStatus)) return
    setPending(nextStatus)
  }

  const applyStatus = async () => {
    if (busy) return
    if (!transitions.includes(pending)) {
      setPending(null)
      toast.error('Trạng thái đơn đã thay đổi. Vui lòng kiểm tra lại đơn.')
      return
    }
    setBusy(true)
    try {
      const updated = await adminApi.setOrderStatus(order.id, pending, {
        note: internalNote.trim() || undefined,
        customerMessage: notifyCustomer && customerMessage.trim() ? customerMessage.trim() : undefined,
      })
      setData(updated)
      reload({ quiet: true })
      setNextStatus('')
      setInternalNote('')
      setCustomerMessage('')
      setNotifyCustomer(false)
      toast.success(`Đã cập nhật: ${ORDER_STATUS[pending].label}`)
    } catch (e) {
      toast.error(errorMessage(e))
      reload({ quiet: true })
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
      reload({ quiet: true })
      setEditItem(null)
      toast.success('Đã cập nhật số lượng và tổng tiền')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <nav className="mb-2 text-sm text-slate-500" aria-label="Breadcrumb">
        <Link to="/admin" className="hover:text-ink hover:underline">
          Trang chủ
        </Link>
        <span className="mx-1.5">/</span>
        <Link to="/admin/orders" className="hover:text-ink hover:underline">
          Quản lý đơn hàng
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-slate-700">{order.orderCode}</span>
      </nav>

      <Link to="/admin/orders" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-ink hover:underline">
        <ArrowLeft size={16} /> Quay lại danh sách
      </Link>

      <PageHeader
        title={`Đơn hàng ${order.orderCode}`}
        subtitle={`Đặt lúc ${formatDateTime(order.orderDate)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.orderStatus} awaitingPayment={awaitingPayment} />
            <PaymentBadge status={order.paymentStatus} />
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        {/* Cot trai: thong tin + san pham */}
        <div className="space-y-4 xl:col-span-2">
          {/* A. Thong tin don */}
          <section className="card p-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Thông tin đơn hàng</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-xs text-slate-500">Mã đơn</p>
                <p className="font-semibold text-ink">{order.orderCode}</p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-xs text-slate-500">Ngày tạo</p>
                <p className="font-semibold text-slate-800">{formatDateTime(order.orderDate)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-xs text-slate-500">Tổng giá trị</p>
                <p className="font-bold text-red-600">{formatMoney(order.totalAmount)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-xs text-slate-500">Trạng thái đơn</p>
                <div className="mt-1">
                  <OrderStatusBadge status={order.orderStatus} awaitingPayment={awaitingPayment} />
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-xs text-slate-500">Thanh toán</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <PaymentBadge status={order.paymentStatus} />
                  <span className="text-xs text-slate-600">{PAYMENT_METHOD[order.paymentMethod] ?? order.paymentMethod}</span>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                <p className="text-xs text-slate-500">Số lượng SP</p>
                <p className="font-semibold text-slate-800">{order.totalQuantity} sản phẩm</p>
              </div>
            </div>
          </section>

          {/* B. Khach hang */}
          <section className="card p-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Thông tin khách hàng</h2>
            <div className="flex flex-wrap items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink text-lg font-bold text-white">
                {avatarLetter(customerName)}
              </span>
              <div className="min-w-0 flex-1 grid gap-1 sm:grid-cols-2">
                <InfoRow icon={User} label="Họ tên">
                  {customerName}
                </InfoRow>
                <InfoRow icon={Phone} label="Số điện thoại">
                  <a href={`tel:${order.phone}`} className="hover:text-ink hover:underline">
                    {order.phone}
                  </a>
                </InfoRow>
                <InfoRow icon={Mail} label="Email">
                  {order.customerEmail ? (
                    <a href={`mailto:${order.customerEmail}`} className="hover:text-ink hover:underline">
                      {order.customerEmail}
                    </a>
                  ) : (
                    '—'
                  )}
                </InfoRow>
                <InfoRow icon={MapPin} label="Địa chỉ giao hàng">
                  <span className="font-normal">
                    <span className="font-medium">{order.recipientName}</span>
                    <br />
                    {order.shippingAddress}
                  </span>
                </InfoRow>
              </div>
            </div>
            {order.note && (
              <div className="mt-3 flex gap-2 rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2.5 text-sm text-amber-900">
                <NotebookPen size={16} className="mt-0.5 shrink-0" />
                <p>
                  <span className="font-semibold">Ghi chú khách: </span>
                  {order.note}
                </p>
              </div>
            )}
          </section>

          {/* C. San pham */}
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
              <h2 className="text-base font-semibold text-slate-800">Sản phẩm đặt mua</h2>
              {!canEditItems && (
                <span className="text-xs text-slate-500">Chỉ sửa được số lượng đơn COD đang chờ xác nhận / đã xác nhận</span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="th">Sản phẩm</th>
                    <th className="th">SKU</th>
                    <th className="th text-right">Đơn giá</th>
                    <th className="th text-center">SL</th>
                    <th className="th text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map((i) => {
                    const editing = editItem?.id === i.id
                    return (
                      <tr key={i.id}>
                        <td className="td">
                          <div className="flex items-center gap-3">
                            <ProductImage
                              product={{ id: i.productId, name: i.productName, imageUrl: i.imageUrl }}
                              className="h-12 w-12 shrink-0 rounded-lg"
                              emojiSize="text-lg"
                            />
                            <span className="font-medium text-slate-800">{i.productName}</span>
                          </div>
                        </td>
                        <td className="td font-mono text-xs text-slate-500">SP-{i.productId}</td>
                        <td className="td text-right tabular-nums">{formatMoney(i.unitPrice)}</td>
                        <td className="td">
                          <div className="flex items-center justify-center gap-2">
                            {editing ? (
                              <>
                                <QuantityInput
                                  value={editItem.quantity}
                                  min={1}
                                  max={999}
                                  onChange={(q) => setEditItem({ id: i.id, quantity: q })}
                                  disabled={busy}
                                />
                                <button type="button" className="btn-primary btn-sm" onClick={saveItem} disabled={busy} aria-label="Lưu">
                                  {busy ? <Loader2 className="animate-spin" size={14} /> : <Check size={14} />}
                                </button>
                                <button type="button" className="btn-secondary btn-sm" onClick={() => setEditItem(null)} disabled={busy} aria-label="Hủy">
                                  <X size={14} />
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="min-w-8 text-center font-medium">{i.quantity}</span>
                                {canEditItems && (
                                  <button
                                    type="button"
                                    className="btn-ghost btn-sm"
                                    onClick={() => setEditItem({ id: i.id, quantity: i.quantity })}
                                    aria-label={`Sửa số lượng ${i.productName}`}
                                  >
                                    <Pencil size={14} />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                        <td className="td text-right font-semibold tabular-nums">{formatMoney(i.subtotal)}</td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-100">
                    <td colSpan={4} className="td text-right text-slate-500">
                      Tạm tính
                    </td>
                    <td className="td text-right tabular-nums">{formatMoney(order.totalAmount)}</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="td text-right text-slate-500">
                      Phí vận chuyển
                    </td>
                    <td className="td text-right tabular-nums text-slate-500">Miễn phí</td>
                  </tr>
                  <tr>
                    <td colSpan={4} className="td text-right text-slate-500">
                      Giảm giá
                    </td>
                    <td className="td text-right tabular-nums text-slate-500">0đ</td>
                  </tr>
                  <tr className="border-t border-slate-200 bg-slate-50">
                    <td colSpan={4} className="td text-right font-semibold text-slate-800">
                      Tổng thanh toán
                    </td>
                    <td className="td text-right text-lg font-extrabold tabular-nums text-red-600">{formatMoney(order.totalAmount)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Lich su trang thai */}
          {history.length > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Lịch sử trạng thái</h2>
              <ul className="divide-y divide-slate-100">
                {[...history].reverse().map((h) => (
                  <li key={h.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-medium text-slate-800">
                        {h.fromStatus ? `${ORDER_STATUS[h.fromStatus]?.label ?? h.fromStatus} → ` : ''}
                        {ORDER_STATUS[h.toStatus]?.label ?? h.toStatus}
                      </p>
                      {h.note && <p className="mt-0.5 text-xs text-slate-500">Nội bộ: {h.note}</p>}
                      {h.customerMessage && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-soft">
                          <Bell size={12} /> {h.customerMessage}
                        </p>
                      )}
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <p>{formatDateTime(h.createdAt)}</p>
                      {h.staffName && <p className="mt-0.5 font-medium text-slate-600">{h.staffName}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Cot phai: timeline + cap nhat */}
        <div className="space-y-4">
          <section className="card p-5">
            <h2 className="mb-4 text-base font-semibold text-ink">Theo dõi đơn hàng</h2>
            <OrderTimeline status={order.orderStatus} orderDate={order.orderDate} history={history} />
          </section>

          <section className="card p-5">
            <h2 className="mb-1 text-base font-semibold text-ink">Cập nhật trạng thái</h2>
            <p className="mb-4 text-xs text-slate-500">
              {canApprove ? 'Kiểm tra đơn trước khi duyệt để cửa hàng bắt đầu chuẩn bị hàng.' : 'Chỉ hiển thị các bước chuyển hợp lệ tiếp theo.'}
            </p>

            {transitions.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                Đơn hàng đã kết thúc — không thể cập nhật thêm.
              </div>
            ) : (
              <div className="space-y-3">
                {!canApprove && (
                  <div>
                    <label className="label" htmlFor="next-status">Trạng thái tiếp theo</label>
                    <select id="next-status" className="input" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                      <option value="">-- Chọn trạng thái --</option>
                      {transitions.map((s) => <option key={s} value={s}>{ORDER_STATUS[s].label}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="label" htmlFor="internal-note">
                    Ghi chú xử lý nội bộ
                  </label>
                  <textarea
                    id="internal-note"
                    className="input min-h-[72px] resize-y"
                    rows={2}
                    placeholder="Ví dụ: Đã kiểm tra tồn kho, chuẩn bị đóng gói..."
                    value={internalNote}
                    onChange={(e) => setInternalNote(e.target.value.slice(0, 500))}
                  />
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-ink"
                    checked={notifyCustomer}
                    onChange={(e) => setNotifyCustomer(e.target.checked)}
                  />
                  <span className="text-sm text-slate-700">
                    <span className="font-medium">Viết thông báo riêng cho khách</span>
                    <span className="mt-0.5 block text-xs text-slate-500">Mặc định hệ thống sẽ gửi thông báo theo trạng thái mới</span>
                  </span>
                </label>
                {notifyCustomer && (
                  <div>
                    <label className="label" htmlFor="customer-msg">
                      Nội dung thông báo khách
                    </label>
                    <textarea
                      id="customer-msg"
                      className="input min-h-[72px] resize-y"
                      rows={2}
                      placeholder="Đơn hàng của bạn đang được giao..."
                      value={customerMessage}
                      onChange={(e) => setCustomerMessage(e.target.value.slice(0, 500))}
                    />
                  </div>
                )}
                {canApprove ? (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn-primary flex-1" disabled={busy} onClick={() => setPending('CONFIRMED')}>
                      <Check size={16} aria-hidden="true" /> Duyệt đơn
                    </button>
                    <button type="button" className="btn-secondary" disabled={busy} onClick={() => setPending('CANCELLED')}>Hủy đơn</button>
                  </div>
                ) : (
                  <button type="button" className="btn-primary w-full" disabled={!transitions.includes(nextStatus) || busy} onClick={requestStatusUpdate}>
                    {busy && <Loader2 className="animate-spin" size={16} />}
                    Cập nhật trạng thái
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="card flex items-start gap-3 p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <CreditCard size={16} />
            </span>
            <div className="text-sm">
              <p className="font-medium text-slate-800">{PAYMENT_METHOD[order.paymentMethod] ?? order.paymentMethod}</p>
              <p className="mt-0.5 text-slate-500">
                {order.paymentMethod !== 'COD'
                  ? order.paymentStatus === 'PAID'
                    ? 'Đã thanh toán qua VNPay.'
                    : 'Chờ khách thanh toán qua VNPay. Chưa thanh toán thì chỉ được hủy đơn.'
                  : order.paymentStatus === 'PAID'
                    ? 'Đã thu tiền khi giao hàng thành công.'
                    : 'Thu tiền mặt khi giao. Tự đánh dấu đã thanh toán khi hoàn thành đơn.'}
              </p>
              {order.orderStatus === 'CANCELLED' && isPaidVnpayOrder(order) && (
                <p className="mt-2 text-xs font-medium text-amber-800">Kiểm tra và xử lý hoàn tiền VNPay thủ công.</p>
              )}
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={!!pending}
        title={pending === 'CONFIRMED' ? 'Duyệt đơn hàng' : 'Xác nhận cập nhật trạng thái'}
        message={
          pending === 'CANCELLED'
            ? order.paymentStatus === 'PAID' && order.paymentMethod !== 'COD'
              ? 'Đơn đã thanh toán qua VNPay: hủy đơn sẽ hoàn kho nhưng bạn cần hoàn tiền cho khách thủ công. Bạn có chắc chắn?'
              : 'Hủy đơn hàng sẽ hoàn lại số lượng sản phẩm vào kho. Bạn có chắc chắn?'
            : pending === 'COMPLETED'
              ? order.paymentMethod === 'COD'
                ? 'Đơn hàng sẽ được đánh dấu hoàn thành và đã thanh toán (COD). Bạn có chắc chắn?'
                : 'Đơn hàng sẽ được đánh dấu hoàn thành. Bạn có chắc chắn?'
              : pending === 'CONFIRMED'
                ? 'Đơn sẽ chuyển sang Đang chuẩn bị hàng và khách sẽ nhận thông báo.'
                : `Chuyển đơn hàng sang trạng thái "${ORDER_STATUS[pending]?.label}"?`
        }
        danger={pending === 'CANCELLED'}
        loading={busy}
        confirmText={pending === 'CONFIRMED' ? 'Duyệt đơn' : 'Xác nhận'}
        onClose={() => { if (!busy) setPending(null) }}
        onConfirm={applyStatus}
      />
    </div>
  )
}
