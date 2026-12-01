import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, Package, CreditCard, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { notificationApi } from '../api'
import { useAuth } from '../context/AuthContext'
import {
  connectNotificationSocket,
  disconnectNotificationSocket,
  subscribeNotifications,
} from '../features/notifications/notificationSocket'
import { formatDateTime } from '../utils/format'

const TYPE_ICON = {
  ORDER_PLACED: Package,
  PAYMENT_SUCCESS: CreditCard,
  ORDER_STATUS: RefreshCw,
}

export default function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)
  const ref = useRef(null)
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
    try {
      const list = await notificationApi.list()
      const rows = Array.isArray(list) ? list : []
      setItems(rows)
      setUnread(rows.filter((n) => !n.read).length)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [user])

  // REST sync khi login + STOMP realtime; ngat khi logout / doi tai khoan
  useEffect(() => {
    if (!user) {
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
    try {
      if (!n.read) {
        await notificationApi.markRead(n.id)
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
        setUnread((c) => Math.max(0, c - 1))
      }
    } catch {
      /* still navigate */
    }
    setOpen(false)
    if (n.orderId) navigate(`/account/orders/${n.orderId}`)
    else navigate('/account/orders')
  }

  const markAll = async () => {
    try {
      await notificationApi.markAllRead()
      setItems((prev) => prev.map((x) => ({ ...x, read: true })))
      setUnread(0)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={toggle}
        className="relative rounded-full p-2 text-ink transition hover:bg-paper"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Thông báo${unread > 0 ? ` (${unread} chưa đọc)` : ''}`}
      >
        <Bell size={20} strokeWidth={1.7} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 z-40 mt-2 w-[min(100vw-2rem,22rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
          role="menu"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-800">Thông báo</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
              >
                <CheckCheck size={14} /> Đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">Đang tải...</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">Chưa có thông báo nào</p>
            ) : (
              items.map((n) => {
                const Icon = TYPE_ICON[n.type] ?? Bell
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => openItem(n)}
                    className={`flex w-full gap-3 border-b border-slate-50 px-4 py-3 text-left transition hover:bg-paper ${n.read ? 'bg-white' : 'bg-ink/[0.03]'}`}
                    role="menuitem"
                  >
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${n.read ? 'bg-slate-100 text-slate-500' : 'bg-ink/10 text-ink'}`}>
                      <Icon size={15} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm ${n.read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'}`}>
                        {n.title}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500">{n.message}</span>
                      <span className="mt-1 block text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</span>
                    </span>
                    {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-red-500" aria-hidden />}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
