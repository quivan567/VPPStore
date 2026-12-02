import { useState } from 'react'
import { CreditCard, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { paymentApi } from '../api'
import { errorMessage } from '../api/client'

/** Lay link thanh toan VNPay cho don (chua thanh toan) roi chuyen trinh duyet sang cong VNPay. */
export async function redirectToVnpay(orderId) {
  const { paymentUrl } = await paymentApi.createVnpay(orderId)
  window.location.assign(paymentUrl)
}

export default function PayVnpayButton({ orderId, className = 'btn-primary', children = 'Thanh toán qua VNPay', disabled = false }) {
  const [loading, setLoading] = useState(false)

  const pay = async () => {
    if (disabled || loading) return
    setLoading(true)
    try {
      await redirectToVnpay(orderId)
    } catch (err) {
      toast.error(errorMessage(err))
      setLoading(false)
    }
  }

  return (
    <button type="button" className={className} onClick={pay} disabled={loading || disabled}>
      {loading ? <Loader2 className="motion-safe:animate-spin" size={17} aria-hidden="true" /> : <CreditCard size={17} aria-hidden="true" />}
      {loading ? 'Đang mở VNPay…' : children}
    </button>
  )
}
