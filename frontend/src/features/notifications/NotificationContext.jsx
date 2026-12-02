import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { notificationApi } from '../../api'
import { useAuth } from '../../context/AuthContext'
import { connectNotificationSocket, disconnectNotificationSocket, subscribeNotifications } from './notificationSocket'

const NotificationContext = createContext(null)

export function StoreNotificationsProvider({ children }) {
  const { user } = useAuth()
  return <NotificationSession key={user?.id} userId={user?.id}>{children}</NotificationSession>
}

function NotificationSession({ userId, children }) {
  const [items, setItems] = useState(null)
  const [initialUnread, setInitialUnread] = useState(0)
  const [loadError, setLoadError] = useState(false)
  const [markingAll, setMarkingAll] = useState(false)
  const [openingId, setOpeningId] = useState(null)
  const pending = useRef(null)
  const countRequest = useRef(null)
  const loaded = useRef(false)
  const visibleFeeds = useRef(0)

  const loadList = useCallback(async () => {
    if (!userId || pending.current) return
    const controller = new AbortController()
    const incoming = new Map()
    pending.current = { controller, incoming }
    setLoadError(false)
    try {
      const list = await notificationApi.list(controller.signal)
      if (controller.signal.aborted) return
      loaded.current = true
      setItems((current) => {
        const readIds = new Set(current?.filter((item) => item.read).map((item) => item.id))
        const merged = new Map(incoming)
        for (const item of list) merged.set(item.id, item)
        return [...merged.values()]
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt) || right.id - left.id)
          .map((item) => readIds.has(item.id) ? { ...item, read: true } : item)
      })
    } catch {
      if (!controller.signal.aborted && !loaded.current) setLoadError(true)
    } finally {
      if (pending.current?.controller === controller) pending.current = null
    }
  }, [userId])

  useEffect(() => {
    if (!userId) return
    const refreshCount = async () => {
      countRequest.current?.abort()
      const controller = new AbortController()
      countRequest.current = controller
      try {
        const result = await notificationApi.unreadCount(controller.signal)
        if (!controller.signal.aborted) setInitialUnread(result.unreadCount)
      } catch {
        // Keep the last known count while the network is unavailable.
      }
    }

    refreshCount()
    connectNotificationSocket(userId)
    const unsubscribe = subscribeNotifications((item) => {
      pending.current?.incoming.set(item.id, item)
      setItems((current) => current === null || current.some((entry) => entry.id === item.id)
        ? current
        : [item, ...current])
      if (!loaded.current) refreshCount()
      if (!item.read && visibleFeeds.current === 0) toast(item.title || 'Thông báo mới', { duration: 3500 })
    })
    return () => {
      countRequest.current?.abort()
      pending.current?.controller.abort()
      pending.current = null
      unsubscribe()
      disconnectNotificationSocket()
    }
  }, [userId])

  const showFeed = useCallback(() => {
    visibleFeeds.current += 1
    loadList()
    return () => { visibleFeeds.current -= 1 }
  }, [loadList])

  const markRead = async (item) => {
    if (item.read) return
    setOpeningId(item.id)
    try {
      const updated = await notificationApi.markRead(item.id)
      setItems((current) => current?.map((entry) => entry.id === item.id ? updated : entry) ?? null)
    } catch {
      // The order can still be opened if updating the read status fails.
    } finally {
      setOpeningId(null)
    }
  }

  const markAll = async () => {
    if (markingAll || openingId !== null) return
    const visibleIds = new Set(items?.map((item) => item.id))
    setMarkingAll(true)
    try {
      await notificationApi.markAllRead()
      setItems((current) => current?.map((item) => visibleIds.has(item.id) ? { ...item, read: true } : item) ?? null)
      pending.current?.controller.abort()
      pending.current = null
      loadList()
    } catch {
      toast.error('Chưa thể đánh dấu đã đọc. Bạn hãy thử lại.')
    } finally {
      setMarkingAll(false)
    }
  }

  const unread = items?.filter((item) => !item.read).length ?? initialUnread
  const value = { items, unread, loadError, loadList, showFeed, markAll, markRead, markingAll, openingId }
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export function useNotifications() {
  return useContext(NotificationContext)
}
