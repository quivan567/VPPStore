import { useCallback, useEffect, useRef } from 'react'

export function useHeaderPopover(name, activePanel, setActivePanel) {
  const open = activePanel === name
  const wrapper = useRef(null)
  const trigger = useRef(null)
  const timer = useRef(null)

  const cancelTimer = useCallback(() => window.clearTimeout(timer.current), [])
  const close = useCallback(() => {
    cancelTimer()
    setActivePanel((current) => current === name ? null : current)
  }, [cancelTimer, name, setActivePanel])
  const closeAndFocus = useCallback(() => {
    close()
    trigger.current?.focus({ preventScroll: true })
  }, [close])

  useEffect(() => cancelTimer, [cancelTimer])
  useEffect(() => {
    if (!open) return
    const handleOutsidePress = (event) => {
      if (!wrapper.current?.contains(event.target)) close()
    }
    const handleEscape = (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (wrapper.current?.contains(document.activeElement)) closeAndFocus()
      else close()
    }
    document.addEventListener('pointerdown', handleOutsidePress)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePress)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open, close, closeAndFocus])

  return {
    open,
    close,
    closeAndFocus,
    wrapperProps: {
      ref: wrapper,
      onPointerEnter(event) {
        if (event.pointerType !== 'mouse') return
        cancelTimer()
        if (!open) timer.current = window.setTimeout(() => setActivePanel(name), 80)
      },
      onPointerLeave(event) {
        if (event.pointerType !== 'mouse') return
        cancelTimer()
        if (open) {
          timer.current = window.setTimeout(() => {
            if (!wrapper.current?.querySelector(':focus-visible')) close()
          }, 160)
        }
      },
      onBlur(event) {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close()
      },
    },
    triggerProps: {
      ref: trigger,
      'aria-expanded': open,
      onClick() {
        cancelTimer()
        setActivePanel((current) => current === name ? null : name)
      },
    },
  }
}
