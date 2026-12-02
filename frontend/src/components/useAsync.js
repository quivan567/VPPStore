import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/client'

/**
 * Goi API khi mount / khi deps doi. Tra ve { data, loading, error, reload, setData }.
 * Bo qua ket qua cu neu request moi da duoc gui (tranh nhap nhay khi go tim kiem nhanh).
 */
export function useAsync(fn, deps = [], { debounceMs = 0 } = {}) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const request = useRef(null)
  const started = useRef(false)
  const timer = useRef(null)

  const run = useCallback(async (options) => {
    window.clearTimeout(timer.current)
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    started.current = true
    const quiet = options?.quiet === true
    if (!quiet) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fn(controller.signal)
      if (!controller.signal.aborted) setState({ data, loading: false, error: null, completedRun: run })
    } catch (e) {
      if (!controller.signal.aborted) setState((s) => ({
        ...s, loading: false, error: quiet && s.data !== null ? s.error : errorMessage(e), completedRun: run,
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    if (debounceMs > 0 && started.current) timer.current = window.setTimeout(run, debounceMs)
    else run()
    return () => {
      window.clearTimeout(timer.current)
      request.current?.abort()
    }
  }, [run, debounceMs])

  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), [])
  return { data: state.data, error: state.error, loading: state.loading,
    pending: state.completedRun !== run, reload: run, setData }
}
