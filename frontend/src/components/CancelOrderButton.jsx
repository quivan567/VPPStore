import { useState } from 'react'
import toast from 'react-hot-toast'
import { orderApi } from '../api'
import { errorMessage } from '../api/client'
import { isPaidVnpayOrder } from '../utils/customerOrder'
import { ConfirmDialog } from './ui'

export default function CancelOrderButton({ order, onCancelled, onRefresh }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  if (order.orderStatus !== 'PENDING') return null

  const cancel = async () => {
    if (busy) return
    setBusy(true)
    try {
      const updated = await orderApi.cancelMyOrder(order.id)
      toast.success('Đã hủy đơn hàng')
      onCancelled(updated)
    } catch (error) {
      toast.error(errorMessage(error))
      if (error.response?.status === 409) onRefresh()
    } finally {
      setOpen(false)
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className="btn-secondary btn-sm text-red-700" onClick={() => setOpen(true)}>
        Hủy đơn
      </button>
      <ConfirmDialog
        open={open}
        title="Hủy đơn hàng"
        message={isPaidVnpayOrder(order)
          ? `Bạn muốn hủy đơn ${order.orderCode}? Sau khi hủy, vui lòng liên hệ cửa hàng để được hỗ trợ hoàn tiền VNPay.`
          : `Bạn muốn hủy đơn ${order.orderCode}?`}
        confirmText="Xác nhận hủy"
        danger
        loading={busy}
        onConfirm={cancel}
        onClose={() => { if (!busy) setOpen(false) }}
      />
    </>
  )
}
