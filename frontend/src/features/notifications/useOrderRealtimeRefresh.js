import { useEffect } from 'react'
import { subscribeNotifications } from './notificationSocket'

/**
 * Khi nhan thong bao lien quan don (admin doi trang thai / thanh toan...),
 * goi lai API don hang ma khong can F5.
 * @param {Function} reload - tu useAsync, nen goi reload({ quiet: true })
 * @param {{ orderId?: string|number|null }} [options] - neu co, chi refresh dung don do
 */
export function useOrderRealtimeRefresh(reload, { orderId } = {}) {
  useEffect(() => {
    if (!reload) return undefined
    return subscribeNotifications((n) => {
      if (n?.orderId == null) return
      if (orderId != null && String(n.orderId) !== String(orderId)) return
      // ORDER_STATUS / PAYMENT_SUCCESS / ORDER_PLACED deu co orderId
      reload({ quiet: true })
    })
  }, [reload, orderId])
}
