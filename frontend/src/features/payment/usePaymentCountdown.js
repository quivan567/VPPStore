import { useEffect, useState } from 'react'

export function usePaymentCountdown(paymentDeadline) {
  const deadline = Date.parse(paymentDeadline)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!Number.isFinite(deadline)) return undefined
    setNow(Date.now())
    const tick = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= deadline) window.clearInterval(tick)
    }, 250)
    return () => window.clearInterval(tick)
  }, [deadline])

  return Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null
}
