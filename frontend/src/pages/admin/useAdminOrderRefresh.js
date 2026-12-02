import { useEffect } from 'react'

export function useAdminOrderRefresh(refresh, enabled) {
  useEffect(() => {
    if (!enabled) return
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') refresh({ quiet: true })
    }
    const timer = window.setInterval(refreshVisible, 12_000)
    document.addEventListener('visibilitychange', refreshVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshVisible)
    }
  }, [refresh, enabled])
}
