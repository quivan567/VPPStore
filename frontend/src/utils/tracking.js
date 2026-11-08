// User Tracking (theo doi hanh vi nguoi dung) - phia Frontend.
//
// - Moi su kien duoc gui len backend (POST /api/tracking, bang sendBeacon -> khong chan trinh duyet, khong bao gio loi ra UI).
//   Backend luu vao bang tracking_events; trang Admin "Hanh vi nguoi dung" doc thong ke tu /api/admin/tracking/*.
// - Doi dia chi bang VITE_TRACKING_ENDPOINT; dat chuoi rong de TAT tracking.
// - Khong ghi su kien trong khu vuc /admin de khong lam sai so lieu.
// - Backend chi nhan cac su kien: page_view, search, search_results, view_product, add_to_cart, purchase,
//   chat_open, chat_message, login, register, logout (xem docs/api-contract.md muc 6).

const SESSION_KEY = 'vpp_tracking_session'
const ENDPOINT = import.meta.env.VITE_TRACKING_ENDPOINT ?? '/api/tracking'

let last = { key: '', at: 0 }

const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

function sessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY)
    if (!id) {
      id = uid()
      sessionStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return 'anonymous'
  }
}

export function trackEvent(name, props = {}) {
  if (!ENDPOINT) return
  const path = window.location.pathname
  if (path.startsWith('/admin')) return

  // StrictMode/dev co the chay effect 2 lan: bo qua su kien trung lap trong 500ms
  const key = `${name}|${path}|${JSON.stringify(props)}`
  const now = Date.now()
  if (key === last.key && now - last.at < 500) return
  last = { key, at: now }

  try {
    const body = JSON.stringify({ name, props, path, sessionId: sessionId() })
    navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }))
  } catch {
    /* khong anh huong trai nghiem nguoi dung */
  }
}
