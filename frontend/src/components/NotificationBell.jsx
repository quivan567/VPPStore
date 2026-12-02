import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, ChevronRight, CreditCard, Loader2, Package, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { notificationApi } from '../api'
import { useAuth } from '../context/AuthContext'
import {
  connectNotificationSocket,
  disconnectNotificationSocket,
  subscribeNotifications,
} from '../features/notifications/notificationSocket'
import { formatDateTime } from '../utils/format'
import { Spinner } from './ui'

const TYPE_STYLE = {
  ORDER_PLACED: { icon: Package, color: 'bg-blue-100 text-blue-800' },
  PAYMENT_SUCCESS: { icon: CreditCard, color: 'bg-emerald-100 text-emerald-800' },
  ORDER_STATUS: { icon: RefreshCw, color: 'bg-indigo-100 text-indigo-800' },
}
const DEFAULT_STYLE = { icon: Bell, color: 'bg-slate-100 text-slate-600' }

export default function NotificationBell({ compact = false }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)
  const [openingId, setOpeningId] = useState(null)
  const ref = useRef(null)
  const triggerRef = useRef(null)
  const openRef = useRef(false)

  useEffect(() => {
    openRef.current = open
  }, [open])

  const refreshCount = useCallback(async () => {
    if (!user) return
    try {
      const res = await notificationApi.unreadCount()
      setUnread(res?.unreadCount ?? 0)
    } catch {
      /* ignore */
    }
  }, [user])

  const loadList = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setLoadError(false)
    try {
      const list = await notificationApi.list()
      setItems(Array.isArray(list) ? list : [])
      refreshCount()
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [user, refreshCount])

  // REST sync khi login + STOMP realtime; ngat khi logout / doi tai khoan
  useEffect(() => {
    if (!user) {
      setOpen(false)
      setItems([])
      setUnread(0)
      disconnectNotificationSocket()
      return undefined
    }

    refreshCount()
    connectNotificationSocket(user.id)

    const unsubscribe = subscribeNotifications((n) => {
      setItems((prev) => {
        if (prev.some((x) => x.id === n.id)) return prev
        return [n, ...prev]
      })
      if (!n.read) {
        setUnread((c) => c + 1)
        if (!openRef.current) {
          toast(n.title || 'Thông báo mới', { duration: 3500 })
        }
      }
    })

    return () => {
      unsubscribe()
      disconnectNotificationSocket()
    }
  }, [user, refreshCount])

  useEffect(() => {
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  if (!user) return null

  const toggle = async () => {
    const next = !open
    setOpen(next)
    if (next) await loadList()
  }

  const openItem = async (n) => {
    if (openingId !== null || markingAll) return
    try {
      if (!n.read) {
        setOpeningId(n.id)
        await notificationApi.markRead(n.id)
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
        setUnread((c) => Math.max(0, c - 1))
      }
    } catch {
      /* still navigate */
    } finally {
      setOpeningId(null)
    }
    setOpen(false)
    if (n.orderId) navigate(`/account/orders/${n.orderId}`)
    else navigate('/account/orders')
  }

  const markAll = async () => {
    if (markingAll || openingId !== null) return
    setMarkingAll(true)
    try {
      await notificationApi.markAllRead()
      setItems((prev) => prev.map((x) => ({ ...x, read: true })))
      setUnread(0)
    } catch {
      toast.error('Chưa thể đánh dấu đã đọc. Bạn hãy thử lại.')
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <div
      className="relative md:border-l md:border-slate-200 md:pl-1"
      ref={ref}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (!open || event.key !== 'Escape') return
        setOpen(false)
        triggerRef.current?.focus()
      }}
    >
      <button
        type="button"
        ref={triggerRef}
        onClick={toggle}
        className={`inline-flex items-center justify-center text-sm font-semibold aria-expanded:bg-blue-100 ${compact ? 'store-toolbar-action size-10' : 'min-h-10 min-w-10 gap-2 rounded-xl px-2 text-ink transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-ink md:px-3'}`}
        aria-controls={open ? 'store-notifications' : undefined}
        aria-expanded={open}
        aria-label={`Thông báo${unread > 0 ? ` (${unread} chưa đọc)` : ''}`}
        title={compact ? 'Thông báo' : undefined}
      >
        <span className="relative grid size-6 shrink-0 place-items-center" aria-hidden="true">
          <Bell size={20} strokeWidth={1.8} />
          {unread > 0 && (
            <span className="absolute -top-1.5 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white ring-2 ring-white">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </span>
        {!compact && <span className="hidden whitespace-nowrap md:inline">Thông báo</span>}
      </button>

      {open && (
        <section
          id="store-notifications"
          aria-labelledby="store-notifications-title"
          className={`absolute top-full right-0 z-40 mt-2 w-[min(calc(100vw-2rem),24rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ${compact ? 'max-md:fixed max-md:inset-x-4 max-md:top-[var(--store-header-nav-height)] max-md:mt-1 max-md:w-auto' : ''}`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-linear-to-r from-blue-50 to-white px-4 py-3">
            <div>
              <h2 id="store-notifications-title" className="font-semibold text-ink">Thông báo</h2>
              {unread > 0 && <p className="text-xs text-slate-600">{unread} chưa đọc</p>}
            </div>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                disabled={markingAll || openingId !== null}
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-ink hover:bg-blue-100 disabled:opacity-50"
              >
                {markingAll ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <CheckCheck size={15} aria-hidden="true" />}
                {markingAll ? 'Đang đánh dấu…' : 'Đọc tất cả'}
              </button>
            )}
          </div>

          <div className="max-h-[min(24rem,55dvh)] overflow-y-auto overscroll-contain" aria-busy={loading}>
            {loading ? (
              <Spinner label="Đang tải thông báo…" />
            ) : loadError ? (
              <div className="px-4 py-6 text-center text-sm text-slate-600">
                <p>Chưa tải được thông báo.</p>
                <button type="button" onClick={loadList} className="btn-secondary btn-sm mt-2">Thử lại</button>
              </div>
            ) : items.length === 0 ? (
              <div className="grid justify-items-center gap-2 px-4 py-8 text-center text-sm text-slate-600">
                <Bell size={24} className="text-slate-400" aria-hidden="true" />
                <p>Chưa có thông báo nào</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((n) => {
                  const { icon: Icon, color } = TYPE_STYLE[n.type] ?? DEFAULT_STYLE
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => openItem(n)}
                        disabled={openingId !== null || markingAll}
                        aria-busy={openingId === n.id}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-blue-100/65 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink ${n.read ? 'bg-white' : 'bg-blue-50'}`}
                      >
                        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${color}`}>
                          <Icon size={17} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm ${n.read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'}`}>
                            {n.title}
                          </span>
                          <span className="mt-0.5 block wrap-break-word text-xs leading-relaxed text-slate-600">{n.message}</span>
                          <span className="mt-1 block text-[11px] text-slate-600">{formatDateTime(n.createdAt)}</span>
                        </span>
                        {!n.read && (
                          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-blue-600">
                            <span className="sr-only">Chưa đọc</span>
                          </span>
                        )}
                        {openingId === n.id
                          ? <Loader2 size={16} className="mt-1 shrink-0 text-ink motion-safe:animate-spin" aria-hidden="true" />
                          : <ChevronRight size={16} className="mt-1 shrink-0 text-slate-500" aria-hidden="true" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
