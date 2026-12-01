import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

/**
 * STOMP client dung chung cho thong bao realtime.
 * Auth: cookie JSESSIONID (cung origin qua Vite proxy /ws).
 * Subscribe: /user/queue/notifications (BE convertAndSendToUser theo email session).
 */

let client = null
let activeUserId = null
const listeners = new Set()

function emit(notification) {
  listeners.forEach((fn) => {
    try {
      fn(notification)
    } catch (e) {
      console.warn('[notifications] listener error', e)
    }
  })
}

function buildClient() {
  const c = new Client({
    // SockJS: HTTP long-poll fallback + WebSocket; credentials = cookie Session
    webSocketFactory: () => new SockJS('/ws'),
    reconnectDelay: 4000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      c.subscribe('/user/queue/notifications', (frame) => {
        try {
          const payload = JSON.parse(frame.body)
          if (payload?.id != null) emit(payload)
        } catch (e) {
          console.warn('[notifications] bad payload', e)
        }
      })
    },
    onStompError: (frame) => {
      console.warn('[notifications] STOMP error', frame.headers?.message ?? frame.body)
    },
    onWebSocketClose: () => {
      /* Client tu reconnect neu chua deactivate */
    },
  })
  return c
}

/** Ket noi (hoac doi user). Goi khi dang nhap / user co san. */
export function connectNotificationSocket(userId) {
  if (!userId) {
    disconnectNotificationSocket()
    return
  }
  if (client?.active && activeUserId === userId) return

  disconnectNotificationSocket()
  activeUserId = userId
  client = buildClient()
  client.activate()
}

export function disconnectNotificationSocket() {
  activeUserId = null
  if (client) {
    try {
      client.deactivate()
    } catch {
      /* ignore */
    }
    client = null
  }
}

/** Dang ky nhan notification:new. Tra ve ham huy dang ky. */
export function subscribeNotifications(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
