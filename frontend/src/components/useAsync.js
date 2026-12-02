import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/client'

/**
 * Goi API khi mount / khi deps doi. Tra ve { data, loading, error, reload, setData }.
 * Bo qua ket qua cu neu request moi da duoc gui (tranh nhap nhay khi go tim kiem nhanh).
 */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const seq = useRef(0)

  const run = useCallback(async (options) => {
    const id = ++seq.current
    const quiet = options?.quiet === true
    if (!quiet) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fn()
      if (id === seq.current) setState({ data, loading: false, error: null })
    } catch (e) {
      if (id === seq.current) setState((s) => ({
        ...s, loading: false, error: quiet && s.data !== null ? s.error : errorMessage(e),
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    run()
    return () => { seq.current++ }
  }, [run])

  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), [])
  return { ...state, reload: run, setData }
}
