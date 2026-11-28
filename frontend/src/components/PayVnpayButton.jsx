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

export default function PayVnpayButton({ orderId, className = 'btn-primary', children = 'Thanh toán qua VNPay' }) {
  const [loading, setLoading] = useState(false)

  const pay = async () => {
    setLoading(true)
    try {
      await redirectToVnpay(orderId)
    } catch (err) {
      toast.error(errorMessage(err))
      setLoading(false)
    }
  }

  return (
    <button type="button" className={className} onClick={pay} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" size={17} /> : <CreditCard size={17} />}
      {children}
    </button>
  )
}
