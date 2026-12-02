import { useEffect } from 'react'

export function usePaymentExpiryRefresh(deadline, reload) {
  useEffect(() => {
    if (!Number.isFinite(deadline)) return undefined

    let cancelled = false
    const refresh = async () => {
      await reload({ quiet: true })
      if (!cancelled) timer = window.setTimeout(refresh, 5000)
    }
    let timer = window.setTimeout(refresh, Math.max(0, deadline - Date.now()))

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [deadline, reload])
}
